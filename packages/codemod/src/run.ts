/**
 * Runs transforms over files: each file is read once, passed through every
 * transform that accepts it, and written once when something changed.
 */
import {
  accessSync,
  constants,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import {
  composeLineMaps,
  diffLineMap,
  findTodos,
  insertTodos,
  oneLine,
  todoText,
} from './todo'
import { pandaConfigReader, type PandaConfig } from './panda-config'
import {
  cerberusDependencies,
  projectReader,
  readProject,
  type Dependency,
  type Project,
} from './packages'
import { RULES, UNKNOWN_RULE } from './rules'
import type { RootSpot } from './guided/roots'
import type { Edit, Flag, Transform } from './types'

export interface FileResult {
  /** Relative to the working directory, with `/` separators. */
  file: string
  before: string
  after: string
  /** The transforms that changed it. */
  transforms: string[]
}

export interface FileError {
  file: string
  transform: string
  message: string
}

export interface TransformCount {
  files: number
  edits: number
  flags: number
}

export interface RunResult {
  /** How many files were read. */
  scanned: number
  /** The files that changed. */
  changed: FileResult[]
  edits: Edit[]
  flags: Flag[]
  errors: FileError[]
  /** Per transform, by name, in run order. */
  counts: Record<string, TransformCount>
  /**
   * Set when the run meant to write but a file couldn't be written, so
   * nothing was: `errors` says why (transform `write`).
   */
  unwritten?: true
  /**
   * MDX files that import Cerberus, relative to the working directory. The
   * codemod doesn't read MDX, so a person migrates them.
   */
  unscanned?: string[]
  /**
   * The project at the working directory: its package manager and its
   * dependencies, resolved. The next steps build the install step from it.
   */
  project?: Project | null
  /** Parts outside their root (guide §6), found after the run. */
  rootless?: RootSpot[]
}

export interface RunOptions {
  /** Absolute paths. */
  files: string[]
  transforms: Transform[]
  cwd: string
  /** Write the changed files. Off for `--dry-run`. */
  write: boolean
  /** MDX files that import Cerberus, relative: listed, not transformed. */
  unscanned?: string[]
  onEdit?: (edit: Edit) => void
  onFlag?: (flag: Flag) => void
}

/** The specs of a project's dependencies, as `package.json` merges them. */
const specsOf = (project: Project | null): Record<string, string> =>
  Object.fromEntries(project?.dependencies.map((d) => [d.name, d.spec]) ?? [])

export interface SourceError {
  transform: string
  message: string
}

export interface SourceResult {
  output: string
  /** The transforms that changed it, in run order. */
  transforms: string[]
  /** Lines are in the source as given. */
  edits: Edit[]
  /** Lines are in the output, on the flagged code under its TODO comment. */
  flags: Flag[]
  errors: SourceError[]
}

export interface SourceOptions {
  /** Relative to the working directory, with `/` separators. */
  file: string
  transforms: Transform[]
  dependencies?: () => Record<string, string>
  /**
   * The Cerberus packages: `TransformContext.cerberus`. Without it, read
   * from `dependencies` alone (no catalogs or `node_modules`).
   */
  cerberus?: () => Dependency[]
  /** The Panda config for a `styled-system` specifier: `TransformContext.panda`. */
  panda?: (specifier?: string) => PandaConfig | null
  /** Called after each transform with its edits, in source lines. */
  onEdit?: (edit: Edit) => void
}

/**
 * Pass one file's source through every transform that accepts it. After each
 * transform, its flags become TODO comments, so the next transform sees them
 * and a later run finds them.
 */
export function transformSource(
  source: string,
  options: SourceOptions,
): SourceResult {
  const steps = transformSteps(source, options)
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}

/**
 * `transformSource` one transform at a time: yields each transform's name
 * once it has run (or skipped the file), and returns the result after the
 * last one. A runner can step many files through transform 1, then
 * transform 2, and get what `transformSource` gives for each.
 */
export function* transformSteps(
  source: string,
  options: SourceOptions,
): Generator<string, SourceResult, void> {
  const { file, transforms } = options
  const result: SourceResult = {
    output: source,
    transforms: [],
    edits: [],
    flags: [],
    errors: [],
  }
  // From a line in the current source back to the source given
  let toSource = (line: number) => line

  for (const transform of transforms) {
    if (transform.accepts(file)) {
      const step = applyTransform(transform, result.output, options)
      if ('error' in step) {
        result.errors.push({ transform: transform.name, message: step.error })
      } else {
        for (const edit of step.edits) {
          const recorded = { ...edit, line: toSource(edit.line) }
          result.edits.push(recorded)
          options.onEdit?.(recorded)
        }
        const rewritten = step.output ?? result.output
        const rewrite = diffLineMap(result.output, rewritten)
        const todos = insertTodos(
          rewritten,
          file,
          step.flags.map((flag) => ({
            ...flag,
            line: rewrite.forward(flag.line),
          })),
        )
        const map = composeLineMaps(rewrite, todos.map)
        for (const flag of result.flags) flag.line = map.forward(flag.line)
        step.flags.forEach((flag, index) => {
          result.flags.push({
            ...flag,
            line: map.forward(flag.line),
            comment: todos.comments[index],
          })
        })
        const previous = toSource
        toSource = (line) => previous(map.backward(line))

        if (todos.source !== result.output) {
          result.output = todos.source
          result.transforms.push(transform.name)
        }
      }
    }
    yield transform.name
  }
  result.flags = reconcileTodos(result.output, file, transforms, result.flags)
  return result
}

type TransformStep =
  | {
      output: string | undefined
      edits: Edit[]
      flags: Array<Omit<Flag, 'comment'>>
    }
  | { error: string }

/** Run one transform, collecting its edits and flags in its input's lines. */
function applyTransform(
  transform: Transform,
  input: string,
  options: SourceOptions,
): TransformStep {
  const { file } = options
  const edits: Edit[] = []
  const flags: Array<Omit<Flag, 'comment'>> = []
  const seen = new Set<string>()
  const dependencies = options.dependencies ?? (() => ({}))
  try {
    const output = transform.apply(input, {
      file,
      edit(line, from, to) {
        edits.push({ transform: transform.name, file, line, from, to })
      },
      flag(line, rule, message, url) {
        const text = oneLine(message)
        const key = `${line}\n${text}`
        if (seen.has(key)) return
        seen.add(key)
        flags.push({
          transform: transform.name,
          rule,
          file,
          line,
          message: text,
          url,
        })
      },
      dependencies,
      cerberus:
        options.cerberus ?? (() => cerberusDependencies(dependencies())),
      panda: options.panda ?? (() => null),
    })
    return { output, edits, flags }
  } catch (error) {
    return { error: (error as Error).message.split('\n')[0] }
  }
}

/**
 * Pair each flag with its TODO comment in the output, and report the TODO
 * comments no transform raised this time (left by an earlier run, whose code
 * the earlier run rewrote) under the transform that owns their guide section,
 * with the rule id the comment ends with. A second run then reports what the
 * first did. Sorted by line, then by the order of the comments.
 */
function reconcileTodos(
  output: string,
  file: string,
  transforms: Transform[],
  flags: Flag[],
): Flag[] {
  const found = findTodos(output)
  const claimed = new Map<number, Flag>()
  const position = new Map<Flag, number>()
  for (const flag of [...flags].sort((a, b) => a.line - b.line)) {
    if (flag.comment === null) continue
    const prefix = todoText(flag.message, '')
    const todo = found.findLast(
      (t) =>
        t.commentLine < flag.line &&
        !claimed.has(t.commentLine) &&
        t.comment.includes(prefix),
    )
    if (!todo) continue
    claimed.set(todo.commentLine, flag)
    flag.comment = todo.comment
    position.set(flag, todo.commentLine)
  }
  const all = [...flags]
  for (const todo of found) {
    if (claimed.has(todo.commentLine)) continue
    // By the rule's transform, or for a comment without a known rule, by
    // the guide section its link points at
    const section = todo.url.split('#')[1]
    const ruleOwner = todo.rule && ruleTransform(todo.rule)
    const owner = transforms.find(
      (t) =>
        t.accepts(file) &&
        (ruleOwner
          ? t.name === ruleOwner
          : section && t.sections?.includes(section)),
    )
    if (!owner) continue
    const flag: Flag = {
      transform: owner.name,
      rule: todo.rule ?? UNKNOWN_RULE,
      file,
      line: todo.line,
      message: todo.message,
      url: todo.url,
      comment: todo.comment,
    }
    all.push(flag)
    position.set(flag, todo.commentLine)
  }
  return all.sort(
    (a, b) =>
      a.line - b.line || (position.get(a) ?? 0) - (position.get(b) ?? 0),
  )
}

/** The transform that raises a rule, or `undefined` for an id it doesn't know. */
const ruleTransform = (rule: string): string | undefined =>
  Object.hasOwn(RULES, rule)
    ? RULES[rule as keyof typeof RULES].transform
    : undefined

const relative = (cwd: string, absolute: string) =>
  path.relative(cwd, absolute).split(path.sep).join('/')

function emptyResult(options: RunOptions): RunResult {
  const result: RunResult = {
    scanned: options.files.length,
    changed: [],
    edits: [],
    flags: [],
    errors: [],
    counts: Object.fromEntries(
      options.transforms.map((t) => [t.name, { files: 0, edits: 0, flags: 0 }]),
    ),
  }
  if (options.unscanned?.length) result.unscanned = [...options.unscanned]
  result.project = readProject(options.cwd)
  return result
}

/** Add one file's outcome to the run. */
function record(
  result: RunResult,
  options: RunOptions,
  absolute: string,
  before: string,
  source: SourceResult,
) {
  const file = relative(options.cwd, absolute)
  for (const edit of source.edits) result.counts[edit.transform].edits++
  for (const flag of source.flags) {
    result.counts[flag.transform].flags++
    options.onFlag?.(flag)
  }
  for (const name of source.transforms) result.counts[name].files++
  result.edits.push(...source.edits)
  result.flags.push(...source.flags)
  result.errors.push(...source.errors.map((error) => ({ file, ...error })))
  if (source.output !== before) {
    result.changed.push({
      file,
      before,
      after: source.output,
      transforms: source.transforms,
    })
  }
}

/** The file system calls `writeChanges` makes, so tests can fail them. */
export interface WriteFs {
  access: (file: string) => void
  mode: (file: string) => number
  write: (file: string, text: string, mode: number) => void
  rename: (from: string, to: string) => void
  remove: (file: string) => void
}

const nodeFs: WriteFs = {
  access: (file) => accessSync(file, constants.W_OK),
  mode: (file) => statSync(file).mode,
  write: (file, text, mode) => writeFileSync(file, text, { mode }),
  rename: renameSync,
  remove: (file) => rmSync(file, { force: true }),
}

/** The temporary file a change is staged in, next to its file. */
export function stagedPath(absolute: string): string {
  return path.join(
    path.dirname(absolute),
    `.${path.basename(absolute)}.cerberus-codemod.tmp`,
  )
}

const writeError = (file: string, error: unknown): FileError => ({
  file,
  transform: 'write',
  message: (error as Error).message.split('\n')[0],
})

/**
 * Write every changed file, or none. Each file must be writable, and each
 * change is written to a temporary file next to it first; if any of that
 * fails, the temporary files are removed, nothing is written, and the run is
 * marked `unwritten` with an error per file. Only then are the temporary
 * files renamed into place. A rename that fails (rare: the folder changed
 * under the run) is an error too, but the renames before it stay.
 */
export function writeChanges(
  result: RunResult,
  cwd: string,
  fs: WriteFs = nodeFs,
): void {
  const staged: Array<{ file: string; absolute: string; temp: string }> = []
  const failed: FileError[] = []
  for (const { file, after } of result.changed) {
    const absolute = path.resolve(cwd, file)
    const temp = stagedPath(absolute)
    try {
      fs.access(absolute)
      fs.write(temp, after, fs.mode(absolute) & 0o777)
      staged.push({ file, absolute, temp })
    } catch (error) {
      failed.push(writeError(file, error))
    }
  }
  if (failed.length) {
    for (const { temp } of staged) fs.remove(temp)
    result.errors.push(...failed)
    result.unwritten = true
    return
  }
  for (const { file, absolute, temp } of staged) {
    try {
      fs.rename(temp, absolute)
    } catch (error) {
      fs.remove(temp)
      result.errors.push(writeError(file, error))
    }
  }
}

/**
 * The context readers a run shares across files: the project of the nearest
 * `package.json` (its dependencies, and its Cerberus packages resolved
 * through catalogs and `node_modules`), and Panda configs as the run leaves them (a config the run
 * changes is read after the same transforms).
 */
function contextReaders(options: RunOptions) {
  const project = projectReader()
  const context = (absolute: string) => ({
    dependencies: () => specsOf(project(absolute)),
    cerberus: () => cerberusDependencies(project(absolute)?.dependencies ?? []),
  })
  const files = new Set(options.files)
  const panda = pandaConfigReader({
    cwd: options.cwd,
    transformed: (absolute, source) => {
      if (!files.has(absolute)) return undefined
      return transformSource(source, {
        file: relative(options.cwd, absolute),
        transforms: options.transforms,
        ...context(absolute),
        panda: (specifier) => panda(absolute, specifier),
      }).output
    },
  })
  return (absolute: string) => ({
    ...context(absolute),
    panda: (specifier?: string) => panda(absolute, specifier),
  })
}

export function runTransforms(options: RunOptions): RunResult {
  const readers = contextReaders(options)
  const result = emptyResult(options)
  for (const absolute of options.files) {
    const before = readFileSync(absolute, 'utf8')
    const source = transformSource(before, {
      file: relative(options.cwd, absolute),
      transforms: options.transforms,
      ...readers(absolute),
      onEdit: options.onEdit,
    })
    record(result, options, absolute, before, source)
  }
  if (options.write) writeChanges(result, options.cwd)
  return result
}

/** Where an async run is: transform `index` has seen `done` of `total` files. */
export interface RunProgress {
  transform: string
  index: number
  done: number
  /** The files this transform reads. */
  total: number
}

export interface AsyncRunOptions extends RunOptions {
  /** After a transform has seen a file it reads. */
  onProgress?: (progress: RunProgress) => void
  /**
   * Awaited once a transform has seen every file, before the next one
   * starts. A progress display can hold here.
   */
  onTransformEnd?: (name: string, index: number) => void | Promise<void>
  /** Stops the run between files, before anything is written. */
  signal?: AbortSignal
  /** Yield to the event loop at least this often, in ms. Default 12. */
  sliceMs?: number
}

/**
 * `runTransforms` for an interactive display: it runs transform by
 * transform across all the files (each file still sees the transforms in
 * order), yields to the event loop between files, and writes every changed
 * file at the end. It returns what `runTransforms` returns; only the order
 * of `onEdit` calls differs. An aborted run throws the signal's reason and
 * writes nothing.
 */
export async function runTransformsAsync(
  options: AsyncRunOptions,
): Promise<RunResult> {
  const { transforms, signal, sliceMs = 12 } = options
  const readers = contextReaders(options)
  const entries = options.files.map((absolute) => ({
    absolute,
    file: relative(options.cwd, absolute),
    before: '',
    steps: undefined as Generator<string, SourceResult, void> | undefined,
  }))
  const start = (entry: (typeof entries)[number]) => {
    if (!entry.steps) {
      entry.before = readFileSync(entry.absolute, 'utf8')
      entry.steps = transformSteps(entry.before, {
        file: entry.file,
        transforms,
        ...readers(entry.absolute),
        onEdit: options.onEdit,
      })
    }
    return entry.steps
  }

  let slice = performance.now()
  const breathe = async () => {
    if (performance.now() - slice < sliceMs) return
    await new Promise((resolve) => setImmediate(resolve))
    signal?.throwIfAborted()
    slice = performance.now()
  }

  signal?.throwIfAborted()
  for (const [index, transform] of transforms.entries()) {
    const total = entries.filter((e) => transform.accepts(e.file)).length
    let done = 0
    for (const entry of entries) {
      start(entry).next()
      if (transform.accepts(entry.file)) {
        done++
        options.onProgress?.({ transform: transform.name, index, done, total })
        await breathe()
      }
    }
    await options.onTransformEnd?.(transform.name, index)
    signal?.throwIfAborted()
  }

  const outcomes = entries.map((entry) => {
    const step = start(entry).next()
    return { entry, source: step.value as SourceResult }
  })
  const result = emptyResult(options)
  for (const { entry, source } of outcomes) {
    record(result, options, entry.absolute, entry.before, source)
  }
  if (options.write) writeChanges(result, options.cwd)
  return result
}
