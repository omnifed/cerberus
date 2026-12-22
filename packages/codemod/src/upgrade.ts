/**
 * The package upgrade: what it changes (catalogs, pnpm settings, installs and
 * `panda codegen`) as a plan, and the commands that run it.
 */
import { spawn } from 'node:child_process'
import {
  accessSync,
  constants,
  existsSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import {
  codegenCommand,
  installChanges,
  installCommands,
  onV2,
  type InstallChanges,
} from './next-steps'
import { readProject, type Project } from './packages'
import {
  mergeYamlList,
  mergeYamlMap,
  setJsonCatalogs,
  setYamlCatalogs,
} from './settings-file'
import { packageVersion } from './version'

/** Where a failed install's output goes, next to the report. */
export const INSTALL_LOG = 'cerberus-v2-install.log'

const PANDA_CONFIGS = ['ts', 'mts', 'js', 'mjs', 'cjs'].map(
  (ext) => `panda.config.${ext}`,
)

/** Runs a command, streaming its output; resolves its exit code. */
export type Runner = (
  argv: string[],
  options: {
    cwd: string
    onOutput: (chunk: string) => void
    /** Stops the command. */
    signal?: AbortSignal
  },
) => Promise<number>

/** Opens an interactive agent; resolves its exit code. */
export type Launcher = (
  argv: string[],
  options: { cwd: string },
) => Promise<number>

export interface FileChange {
  /** Absolute. */
  file: string
  content: string
  /** What changed, for the log: `set 4 catalog entries`. */
  what: string
}

export interface FinishPlan {
  /** The folder of the app's package.json: the commands run there. */
  dir: string
  changes: InstallChanges | null
  files: FileChange[]
  install: string[][]
  /** `panda codegen --clean`, when the app has a Panda config. */
  codegen: string[] | null
  /** Why there is no install: `already on v2`, `no package.json`. */
  skipped?: string
}

const SETTINGS_FILE = 'pnpm-workspace.yaml'

function upFrom(dir: string): string[] {
  const dirs: string[] = []
  let at = path.resolve(dir)
  for (;;) {
    dirs.push(at)
    const parent = path.dirname(at)
    if (parent === at) return dirs
    at = parent
  }
}

/** The folder of the nearest package.json, or null. */
export function packageDir(cwd: string): string | null {
  return (
    upFrom(cwd).find((dir) => existsSync(path.join(dir, 'package.json'))) ??
    null
  )
}

/**
 * The pnpm settings file: the workspace's `pnpm-workspace.yaml`, else a new
 * one next to the lockfile, else in the app's folder.
 */
function settingsFile(dir: string): string {
  const dirs = upFrom(dir)
  const existing = dirs.find((at) => existsSync(path.join(at, SETTINGS_FILE)))
  if (existing) return path.join(existing, SETTINGS_FILE)
  const lock = dirs.find((at) => existsSync(path.join(at, 'pnpm-lock.yaml')))
  return path.join(lock ?? dir, SETTINGS_FILE)
}

const read = (file: string) =>
  existsSync(file) ? readFileSync(file, 'utf8') : ''

/** What `finish` will change and run, without changing anything. */
export function planFinish(
  cwd: string,
  options: { project?: Project | null; version?: string } = {},
): FinishPlan {
  const dir = packageDir(cwd) ?? cwd
  const project =
    options.project === undefined ? readProject(cwd) : options.project
  const codegen = PANDA_CONFIGS.some((name) => existsSync(path.join(cwd, name)))
    ? codegenCommand(project?.packageManager ?? 'npm')
    : null
  if (!project) {
    return {
      dir,
      changes: null,
      files: [],
      install: [],
      codegen,
      skipped: 'no package.json',
    }
  }
  if (onV2(project)) {
    return {
      dir,
      changes: null,
      files: [],
      install: [],
      codegen,
      skipped: 'already on v2',
    }
  }
  const changes = installChanges(project, options.version ?? packageVersion())
  const pending = new Map<string, { content: string; what: string[] }>()
  const change = (
    file: string,
    update: (source: string) => string,
    what: string,
  ) => {
    const before = pending.get(file)
    const source = before ? before.content : read(file)
    pending.set(file, {
      content: update(source),
      what: [...(before?.what ?? []), what],
    })
  }
  if (changes.catalogFile && changes.catalogs.size) {
    const file = path.resolve(dir, changes.catalogFile)
    const count = [...changes.catalogs.values()].flat().length
    change(
      file,
      (source) =>
        changes.catalogFormat === 'json'
          ? setJsonCatalogs(source, changes.catalogs)
          : setYamlCatalogs(source, changes.catalogs),
      `set ${count} catalog ${count === 1 ? 'entry' : 'entries'}`,
    )
  }
  if (changes.allowBuilds || changes.releaseAge) {
    const file = settingsFile(dir)
    if (changes.allowBuilds) {
      change(
        file,
        (source) => mergeYamlMap(source, 'allowBuilds', ['@parcel/watcher']),
        'allow @parcel/watcher to build',
      )
    }
    if (changes.releaseAge) {
      change(
        file,
        (source) =>
          mergeYamlList(source, 'minimumReleaseAgeExclude', [
            '@cerberus-design/*',
            '@jsr/cerberus__*',
          ]),
        'let the Cerberus canary past minimumReleaseAge',
      )
    }
  }
  const files = [...pending].flatMap(([file, { content, what }]) =>
    content === read(file) ? [] : [{ file, content, what: what.join(', ') }],
  )
  return { dir, changes, files, install: installCommands(changes), codegen }
}

/** Whether a command is on PATH (`claude`). */
export function onPath(
  command: string,
  env: Record<string, string | undefined>,
  platform: string = process.platform,
): boolean {
  const exts = platform === 'win32' ? ['.cmd', '.exe', ''] : ['']
  return (env.PATH ?? '')
    .split(path.delimiter)
    .filter(Boolean)
    .some((dir) =>
      exts.some((ext) => {
        try {
          accessSync(path.join(dir, command + ext), constants.X_OK)
          return true
        } catch {
          return false
        }
      }),
    )
}

/** The agent `finish` opens: Claude Code when it's installed. */
export function agentCommand(
  env: Record<string, string | undefined>,
  platform: string = process.platform,
): string | null {
  return onPath('claude', env, platform) ? 'claude' : null
}

export interface InstallOutcome {
  status: 'done' | 'failed' | 'skipped'
  /** What failed: `pnpm install exited 1`. */
  error?: string
  /** The log of a failed install, relative to the root. */
  log?: string
  /** Why it was skipped. */
  reason?: string
  codegen: 'done' | 'failed' | 'skipped'
}

/** Marks next steps done in a report file, so the agent skips them. */
export function markDone(file: string, ids: string[]): boolean {
  if (!ids.length || !existsSync(file)) return false
  try {
    const report = JSON.parse(readFileSync(file, 'utf8'))
    let changed = false
    for (const step of report.nextSteps ?? []) {
      if (ids.includes(step.id) && !step.done) {
        step.done = true
        changed = true
      }
    }
    if (changed) writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`)
    return changed
  } catch {
    return false
  }
}

export const shownCommand = (argv: string[]) => argv.join(' ')

// oxlint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g

/** Color codes out of command output, for the log the agent reads. */
export const plainOutput = (text: string) => text.replace(ANSI, '')

export const defaultRunner: Runner = (argv, { cwd, onOutput, signal }) =>
  new Promise((resolve) => {
    const child = spawn(argv[0], argv.slice(1), {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      // npm, pnpm and npx are .cmd shims on Windows; the arguments are ours
      shell: process.platform === 'win32',
      env: { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? '1' },
    })
    signal?.addEventListener('abort', () => child.kill(), { once: true })
    child.stdout?.on('data', (chunk) => onOutput(String(chunk)))
    child.stderr?.on('data', (chunk) => onOutput(String(chunk)))
    child.on('error', (error) => {
      onOutput(`${error.message}\n`)
      resolve(127)
    })
    child.on('close', (code) => resolve(code ?? 1))
  })

export const defaultLauncher: Launcher = (argv, { cwd }) =>
  new Promise((resolve) => {
    const win = process.platform === 'win32'
    const child = spawn(
      argv[0],
      // Through cmd on Windows: the prompt holds no double quotes
      win ? argv.slice(1).map((arg) => `"${arg}"`) : argv.slice(1),
      { cwd, stdio: 'inherit', shell: win },
    )
    child.on('error', () => resolve(127))
    child.on('close', (code) => resolve(code ?? 0))
  })
