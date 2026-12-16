/**
 * Runs transforms over files: each file is read once, passed through every
 * transform that accepts it, and written once when something changed.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  composeLineMaps,
  diffLineMap,
  findTodos,
  insertTodos,
  oneLine,
  todoText,
} from './todo'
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
}

export interface RunOptions {
  /** Absolute paths. */
  files: string[]
  transforms: Transform[]
  cwd: string
  /** Write the changed files. Off for `--dry-run`. */
  write: boolean
  onEdit?: (edit: Edit) => void
  onFlag?: (flag: Flag) => void
}

const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
]

/** Reads the nearest `package.json` above a file, once per folder. */
function dependencyReader() {
  const cache = new Map<string, Record<string, string>>()
  const read = (dir: string): Record<string, string> => {
    const cached = cache.get(dir)
    if (cached) return cached
    const file = path.join(dir, 'package.json')
    let result: Record<string, string>
    if (existsSync(file)) {
      try {
        const pkg = JSON.parse(readFileSync(file, 'utf8'))
        result = Object.assign(
          {},
          ...DEPENDENCY_FIELDS.map((field) => pkg[field] ?? {}),
        )
      } catch {
        result = {}
      }
    } else {
      const parent = path.dirname(dir)
      result = parent === dir ? {} : read(parent)
    }
    cache.set(dir, result)
    return result
  }
  return (file: string) => read(path.dirname(file))
}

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
    if (!transform.accepts(file)) continue
    const input = result.output
    const edits: Edit[] = []
    const flags: Array<Omit<Flag, 'comment'>> = []
    const seen = new Set<string>()
    let next: string | undefined
    try {
      next = transform.apply(input, {
        file,
        edit(line, from, to) {
          edits.push({ transform: transform.name, file, line, from, to })
        },
        flag(line, message, url) {
          const text = oneLine(message)
          const key = `${line}\n${text}`
          if (seen.has(key)) return
          seen.add(key)
          flags.push({
            transform: transform.name,
            file,
            line,
            message: text,
            url,
          })
        },
        dependencies: options.dependencies ?? (() => ({})),
      })
    } catch (error) {
      result.errors.push({
        transform: transform.name,
        message: (error as Error).message.split('\n')[0],
      })
      continue
    }

    for (const edit of edits) {
      const recorded = { ...edit, line: toSource(edit.line) }
      result.edits.push(recorded)
      options.onEdit?.(recorded)
    }

    const rewritten = next ?? input
    const rewrite = diffLineMap(input, rewritten)
    const todos = insertTodos(
      rewritten,
      file,
      flags.map((flag) => ({ ...flag, line: rewrite.forward(flag.line) })),
    )
    const step = composeLineMaps(rewrite, todos.map)
    for (const flag of result.flags) flag.line = step.forward(flag.line)
    flags.forEach((flag, index) => {
      result.flags.push({
        ...flag,
        line: step.forward(flag.line),
        comment: todos.comments[index],
      })
    })
    const previous = toSource
    toSource = (line) => previous(step.backward(line))

    if (todos.source !== input) {
      result.output = todos.source
      result.transforms.push(transform.name)
    }
  }
  result.flags = reconcileTodos(result.output, file, transforms, result.flags)
  return result
}

/**
 * Pair each flag with its TODO comment in the output, and report the TODO
 * comments no transform raised this time (left by an earlier run, whose code
 * the earlier run rewrote) under the transform that owns their guide section.
 * A second run then reports what the first did. Sorted by line, then by the
 * order of the comments.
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
    const section = todo.url.split('#')[1]
    const owner = transforms.find(
      (t) => t.accepts(file) && section && t.sections?.includes(section),
    )
    if (!owner) continue
    const flag: Flag = {
      transform: owner.name,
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

export function runTransforms(options: RunOptions): RunResult {
  const { files, transforms, cwd, write } = options
  const dependencies = dependencyReader()
  const result: RunResult = {
    scanned: files.length,
    changed: [],
    edits: [],
    flags: [],
    errors: [],
    counts: Object.fromEntries(
      transforms.map((t) => [t.name, { files: 0, edits: 0, flags: 0 }]),
    ),
  }

  for (const absolute of files) {
    const file = path.relative(cwd, absolute).split(path.sep).join('/')
    const before = readFileSync(absolute, 'utf8')
    const source = transformSource(before, {
      file,
      transforms,
      dependencies: () => dependencies(absolute),
      onEdit: options.onEdit,
    })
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
      if (write) writeFileSync(absolute, source.output)
    }
  }
  return result
}
