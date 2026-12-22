/**
 * Type errors, with the ones v1 already had told apart. The codemod checks
 * the app twice: once as it was before the run (git's copy of each changed
 * file, while v1 is still installed), and again on v2. An error in both is
 * not the migration's.
 */
import { spawn } from 'node:child_process'
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

export interface TypeError {
  /** Relative to the app, with `/` separators. */
  file: string
  line: number
  /** `TS2322` */
  code: string
  message: string
  /** TypeScript's last, most specific line, when it has more than one. */
  detail?: string
}

export type TypeCheck =
  | { errors: TypeError[] }
  /** It couldn't run: no TypeScript, no tsconfig, a crash. */
  | { unavailable: string }

/**
 * Runs with the app's own TypeScript, in its own process: it's slow, and it
 * would hold up the screen. Reads `{ tsconfig, overrides }` from stdin.
 * A string, so the bundled CLI needs no second entry file.
 */
const WORKER = String.raw`
const { createRequire } = require('node:module')
const path = require('node:path')
let input = ''
process.stdin.on('data', (d) => (input += d)).on('end', () => {
  const { tsconfig, overrides } = JSON.parse(input)
  const ts = createRequire(tsconfig)('typescript')
  if (typeof ts.createProgram !== 'function') process.exit(3)
  const files = new Map(Object.entries(overrides))
  const read = ts.sys.readFile
  const sys = { ...ts.sys, readFile: (f, e) => files.get(path.resolve(f)) ?? read(f, e) }
  const out = []
  const seen = new Set()
  const check = (config) => {
    if (seen.has(config)) return
    seen.add(config)
    const parsed = ts.getParsedCommandLineOfConfigFile(config, { noEmit: true, incremental: false, composite: false, tsBuildInfoFile: undefined }, { ...sys, onUnRecoverableConfigFileDiagnostic: (d) => { throw new Error(ts.flattenDiagnosticMessageText(d.messageText, ' ')) } })
    if (!parsed.fileNames.length) {
      for (const r of parsed.projectReferences ?? []) check(ts.resolveProjectReferencePath(r))
      return
    }
    const host = ts.createCompilerHost(parsed.options)
    host.readFile = sys.readFile
    const source = host.getSourceFile
    host.getSourceFile = (f, ...rest) => files.has(path.resolve(f)) ? ts.createSourceFile(f, files.get(path.resolve(f)), rest[0], true) : source.call(host, f, ...rest)
    const program = ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options, host })
    for (const d of [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics()]) {
      if (!d.file || d.category !== 1) continue
      const line = d.file.getLineAndCharacterOfPosition(d.start).line + 1
      const [message, ...more] = ts.flattenDiagnosticMessageText(d.messageText, '\n').split('\n')
      out.push({ file: d.file.fileName, line, code: 'TS' + d.code, message, detail: more.at(-1)?.trim() })
    }
  }
  check(tsconfig)
  process.stdout.write(JSON.stringify(out))
})
`

const inApp = (cwd: string, file: string) =>
  path.relative(cwd, file).split(path.sep).join('/')

function runProcess(
  command: string,
  args: string[],
  cwd: string,
  input?: string,
): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, stdio: 'pipe' })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => (stdout += chunk))
    child.stderr.on('data', (chunk) => (stderr += chunk))
    child.on('error', (error) =>
      resolve({ code: 127, stdout, stderr: error.message }),
    )
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }))
    child.stdin.on('error', () => {})
    child.stdin.end(input ?? '')
  })
}

/** `src/a.tsx(3,5): error TS2322: Message`, or null. */
function errorLine(line: string) {
  const middle = line.indexOf('): error TS')
  const open = line.lastIndexOf('(', middle)
  if (middle < 0 || open < 1 || /^\s/.test(line)) return null
  const at = /^(\d+),\d+$/.exec(line.slice(open + 1, middle))
  const colon = line.indexOf(': ', middle + 3)
  const code = line.slice(middle + '): error '.length, colon)
  if (!at || colon < 0 || !/^TS\d+$/.test(code)) return null
  return {
    file: line.slice(0, open),
    line: Number(at[1]),
    code,
    message: line.slice(colon + 2),
  }
}

/** Parses `tsc --pretty false` output. */
export function parseTsc(output: string, cwd: string): TypeError[] {
  const errors: TypeError[] = []
  // An error's indented lines say more: the last one is the cause
  let current: TypeError | undefined
  for (const line of output.split(/\r?\n/)) {
    const error = errorLine(line)
    if (error) {
      const { file, ...rest } = error
      current = { file: inApp(cwd, path.resolve(cwd, file)), ...rest }
      errors.push(current)
    } else if (current && /^[ \t]/.test(line)) {
      current.detail = line.trim()
    } else {
      current = undefined
    }
  }
  return errors
}

function binary(cwd: string, name: string): string | null {
  for (let dir = cwd; ; dir = path.dirname(dir)) {
    const file = path.join(dir, 'node_modules/.bin', name)
    if (existsSync(file)) return file
    if (path.dirname(dir) === dir) return null
  }
}

/**
 * Type-check the app. `overrides` replaces the contents of files by absolute
 * path, without touching the disk.
 */
export async function typeCheck(
  cwd: string,
  overrides: Map<string, string> = new Map(),
): Promise<TypeCheck> {
  const tsconfig = path.join(cwd, 'tsconfig.json')
  if (!existsSync(tsconfig)) return { unavailable: 'no tsconfig.json' }
  const result = await runProcess(
    process.execPath,
    // A large app needs more than Node's default heap
    ['--max-old-space-size=8192', '-e', WORKER],
    cwd,
    JSON.stringify({ tsconfig, overrides: Object.fromEntries(overrides) }),
  )
  if (result.code === 0) {
    try {
      const errors = (JSON.parse(result.stdout) as TypeError[]).map(
        (error) => ({
          ...error,
          file: inApp(cwd, error.file),
        }),
      )
      return { errors }
    } catch {
      return { unavailable: 'TypeScript gave no answer' }
    }
  }
  // TypeScript 7 has no JS API, and its CLI checks the files on disk only
  const tsc = binary(cwd, 'tsc')
  if (!tsc) return { unavailable: 'TypeScript isn’t installed' }
  if (overrides.size) return checkMirror(cwd, tsc, overrides)
  return runTsc(cwd, tsc)
}

async function runTsc(cwd: string, tsc: string): Promise<TypeCheck> {
  const cli = await runProcess(
    tsc,
    [
      ['-p', path.join(cwd, 'tsconfig.json'), '--noEmit', '--pretty', 'false'],
      // Leave the app's .tsbuildinfo alone: some teams commit it
      ['--composite', 'false', '--incremental', 'false'],
      ['--tsBuildInfoFile', 'null'],
    ].flat(),
    cwd,
  )
  const errors = parseTsc(cli.stdout, cwd)
  return cli.code === 0 || errors.length
    ? { errors }
    : { unavailable: (cli.stdout || cli.stderr).trim().split('\n')[0] }
}

const CODE = /\.(?:[cm]?[jt]sx?|json)$/

/**
 * A copy of the repository's code in a temp folder, with `overrides` written
 * over it, for a TypeScript that only reads the disk. What git doesn't track
 * (node_modules, styled-system, build output) is linked, so it costs a second
 * or two. The app's own files are never touched.
 */
async function checkMirror(
  cwd: string,
  tsc: string,
  overrides: Map<string, string>,
): Promise<TypeCheck> {
  const top = await runProcess('git', ['rev-parse', '--show-toplevel'], cwd)
  if (top.code !== 0) {
    return { unavailable: 'this TypeScript needs git to check the v1 code' }
  }
  const root = realpathSync(top.stdout.trim())
  const app = realpathSync(cwd)
  const list = async (...args: string[]) =>
    (await runProcess('git', ['ls-files', '-z', ...args], root)).stdout
      .split('\0')
      .filter(Boolean)
  const mirror = realpathSync(mkdtempSync(path.join(tmpdir(), 'cerberus-v1-')))
  try {
    const links = new Set(
      await list('-oi', '--exclude-standard', '--directory'),
    )
    for (const file of await list('-co', '--exclude-standard')) {
      // An app that doesn't ignore node_modules
      const modules = file.match(/^(?:.*?\/)?node_modules(?=\/)/)
      if (modules) {
        links.add(modules[0])
        continue
      }
      const from = path.join(root, file)
      if (!CODE.test(file) || !existsSync(from)) continue
      const to = path.join(mirror, file)
      mkdirSync(path.dirname(to), { recursive: true })
      copyFileSync(from, to, constants.COPYFILE_FICLONE)
    }
    for (const link of links) {
      const name = link.replace(/\/$/, '')
      const to = path.join(mirror, name)
      if (path.basename(name).startsWith('.env') || existsSync(to)) continue
      mkdirSync(path.dirname(to), { recursive: true })
      symlinkSync(path.join(root, name), to)
    }
    for (const [file, content] of overrides) {
      const to = path.join(
        mirror,
        path.relative(root, path.join(app, path.relative(cwd, file))),
      )
      mkdirSync(path.dirname(to), { recursive: true })
      writeFileSync(to, content)
    }
    const result = await runTsc(
      path.join(mirror, path.relative(root, app)),
      tsc,
    )
    if (!('errors' in result)) return result
    return {
      errors: result.errors.map((error) => ({
        ...error,
        message: error.message.replaceAll(mirror, root),
      })),
    }
  } catch (error) {
    return { unavailable: error instanceof Error ? error.message : 'no copy' }
  } finally {
    // Links are removed, never what they point at
    rmSync(mirror, { recursive: true, force: true })
  }
}

/** The app's files as git has them, for those that differ on disk. */
export async function committedSources(
  cwd: string,
  files: string[],
): Promise<Map<string, string>> {
  const sources = new Map<string, string>()
  for (const file of files) {
    const shown = await runProcess('git', ['show', `HEAD:./${file}`], cwd)
    if (shown.code !== 0) continue
    const absolute = path.resolve(cwd, file)
    if (
      existsSync(absolute) &&
      readFileSync(absolute, 'utf8') !== shown.stdout
    ) {
      sources.set(absolute, shown.stdout)
    }
  }
  return sources
}

/** An error without what the migration moves: its line, and the v1/v2 paths. */
const keyOf = (error: TypeError) =>
  `${error.file}\n${error.code}\n${error.message}`

/** The errors that weren't there before. An old one can be matched once. */
export function newErrors(
  errors: TypeError[],
  baseline: TypeError[] | null,
): TypeError[] {
  const old = new Map<string, number>()
  for (const error of baseline ?? []) {
    old.set(keyOf(error), (old.get(keyOf(error)) ?? 0) + 1)
  }
  return errors.filter((error) => {
    const left = old.get(keyOf(error)) ?? 0
    if (left) old.set(keyOf(error), left - 1)
    return !left
  })
}

/** What an error usually means after this migration, and what to write. */
export interface TypeHint {
  text: string
}

const HINTS: Array<[test: RegExp, hint: string]> = [
  [
    /Cannot find module '.*styled-system/,
    'Run panda codegen --clean, and check the styled-system path in tsconfig.json.',
  ],
  [
    /'(?:open|onOpenChange|size|lazyMount|unmountOnExit)'.*DialogProps|DialogProps.*'(?:open|onOpenChange|size)'/,
    'DialogProps is only the content’s props in v2. Put this on Dialog.Root, and type it with DialogRootProps.',
  ],
  [
    /'shape' does not exist on type 'TagProps'|TagProps/,
    "TagProps is a union of three tags. For the shape, use FilledTagProps['shape']. For props spread on a gradient tag, use GradientTagProps.",
  ],
  [
    /ConditionalValue/,
    "Variant props are responsive in v2. For the plain values, use the recipe’s type from styled-system/recipes: ButtonVariant['size'].",
  ],
  [
    /RadioProps/,
    'RadioProps has only size. Read the group’s variants from RadioGroupRootProps.',
  ],
  [
    /^No overload matches this call/,
    'One of the props isn’t in any form of this component. v1 accepted any prop: delete the one v2 doesn’t know.',
  ],
  [
    /is not assignable to type 'IntrinsicAttributes|does not exist on type 'IntrinsicAttributes/,
    'v1 accepted any prop, and ignored most it didn’t know. If this one did nothing, delete it.',
  ],
  [
    /'string' is not assignable to type 'string\[\]'/,
    'v2 takes a list here: write [value].',
  ],
  [
    /'string' is not assignable to type '"/,
    'v2 types its variants. Narrow the string to the recipe’s values.',
  ],
  [
    /implicitly has an 'any' type/,
    'v1 typed this callback loosely. Annotate the parameter.',
  ],
]

/** The most specific line decides first. */
export const typeHint = (error: TypeError): string | null =>
  [error.detail, error.message]
    .map((line) => line && HINTS.find(([test]) => test.test(line))?.[1])
    .find(Boolean) ?? null

/**
 * The error in one line. For a prop v2 doesn't have, TypeScript starts with
 * the type of every prop and names the wrong one last.
 */
export function typeSummary(error: TypeError): string {
  const prop = error.detail?.match(
    /^Property '([^']+)' does not exist on type 'IntrinsicAttributes/,
  )
  return prop ? `v2 has no “${prop[1]}” prop here` : error.message
}
