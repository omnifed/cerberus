/**
 * `cerberus-codemod finish`, and enter on the summary: the hand-off. It does
 * the steps a person would otherwise run by hand (the package upgrade, with
 * the catalog and pnpm settings it needs, and `panda codegen`), adds the
 * migration skill, and opens Claude Code with the prompt. Without Claude Code,
 * or without a terminal, it prints the prompt for any agent instead.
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
import { DEFAULT_REPORT } from './report'
import {
  mergeYamlList,
  mergeYamlMap,
  setJsonCatalogs,
  setYamlCatalogs,
} from './settings-file'
import {
  AGENT_PROMPT,
  projectRoot,
  skillPlaces,
  writeSkill,
  type AgentId,
} from './skill'
import { packageVersion } from './version'

/** Where a failed install's output goes, next to the report. */
export const INSTALL_LOG = 'cerberus-v2-install.log'

const PANDA_CONFIGS = ['ts', 'mts', 'js', 'mjs', 'cjs'].map(
  (ext) => `panda.config.${ext}`,
)

/** Runs a command, streaming its output; resolves its exit code. */
export type Runner = (
  argv: string[],
  options: { cwd: string; onOutput: (chunk: string) => void },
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

/** The message the agent starts with. */
export function handoffPrompt(options: {
  /** The app's folder, relative to where the agent runs (`.` or `apps/admin`). */
  app: string
  report?: string
  install: InstallOutcome
}): string {
  const { install } = options
  const lines = [`${AGENT_PROMPT}.`]
  if (options.app !== '.') lines.push(`The app is ${options.app}.`)
  if (options.report) lines.push(`The codemod's report is ${options.report}.`)
  if (install.status === 'done') {
    lines.push(
      install.codegen === 'done'
        ? 'The codemod already upgraded the packages and ran panda codegen: those steps are done.'
        : `The codemod already upgraded the packages: that step is done. Codegen still needs to run${install.log ? ` (its last output is in ${install.log})` : ''}.`,
    )
  } else if (install.status === 'failed') {
    lines.push(
      `The codemod tried the package upgrade and it failed (${install.error}). Its output is in ${install.log}: fix that first, then go on.`,
    )
  }
  lines.push(
    'When you get to what only I can do, walk me through it one item at a time.',
  )
  return lines.join(' ')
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

const shown = (argv: string[]) => argv.join(' ')

// oxlint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g

/** Color codes out of command output, for the log the agent reads. */
const plainOutput = (text: string) => text.replace(ANSI, '')

export const defaultRunner: Runner = (argv, { cwd, onOutput }) =>
  new Promise((resolve) => {
    const child = spawn(argv[0], argv.slice(1), {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      // npm, pnpm and npx are .cmd shims on Windows; the arguments are ours
      shell: process.platform === 'win32',
      env: { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? '1' },
    })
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

export interface FinishOptions {
  cwd: string
  env: Record<string, string | undefined>
  stdout: (text: string) => void
  /** Raw output from the commands, as it arrives. */
  write?: (chunk: string) => void
  /** The report `finish` marks and points the agent at. */
  report?: string
  agents?: AgentId[]
  version?: string
  /** Whether to open the agent: needs a terminal. */
  interactive: boolean
  /** The agent to open; found on PATH when not given. */
  agent?: string | null
  run?: Runner
  launch?: Launcher
  copy?: (text: string) => boolean
  project?: Project | null
}

/**
 * Upgrades the packages, runs codegen, adds the skill and opens the agent.
 * Resolves the exit code: the agent's when it opened one.
 */
export async function finish(options: FinishOptions): Promise<number> {
  const { cwd, stdout } = options
  const write =
    options.write ?? ((chunk: string) => stdout(chunk.replace(/\n$/, '')))
  const run = options.run ?? defaultRunner
  const root = projectRoot(cwd)
  const rel = (file: string) =>
    path.relative(root, file).split(path.sep).join('/') || '.'
  const version = options.version ?? packageVersion()
  const plan = planFinish(cwd, { project: options.project, version })

  let install: InstallOutcome = {
    status: 'skipped',
    reason: plan.skipped,
    codegen: 'skipped',
  }
  let log = ''
  const logFile = path.join(cwd, INSTALL_LOG)
  if (!plan.skipped && plan.changes) {
    stdout('Upgrading the packages (Panda CSS v2 needs Node 22 or newer)')
    for (const change of plan.files) {
      writeFileSync(change.file, change.content)
      stdout(`  ${rel(change.file)}: ${change.what}`)
    }
    let failed: string | undefined
    for (const argv of plan.install) {
      stdout(`$ ${shown(argv)}`)
      log += `$ ${shown(argv)}\n`
      const code = await run(argv, {
        cwd: plan.dir,
        onOutput: (chunk) => {
          log += plainOutput(chunk)
          write(chunk)
        },
      })
      if (code !== 0) {
        failed = `${shown(argv)} exited ${code}`
        break
      }
    }
    if (failed) {
      writeFileSync(logFile, log)
      install = {
        status: 'failed',
        error: failed,
        log: rel(logFile),
        codegen: 'skipped',
      }
      stdout(
        `The upgrade failed (${failed}). The agent gets the log: ${rel(logFile)}`,
      )
    } else {
      install = { status: 'done', codegen: 'skipped' }
    }
  }
  if (install.status !== 'failed' && plan.codegen) {
    stdout(`$ ${shown(plan.codegen)}`)
    log += `$ ${shown(plan.codegen)}\n`
    const code = await run(plan.codegen, {
      cwd,
      onOutput: (chunk) => {
        log += plainOutput(chunk)
        write(chunk)
      },
    })
    install.codegen = code === 0 ? 'done' : 'failed'
    if (code !== 0) {
      writeFileSync(logFile, log)
      install.log = rel(logFile)
      stdout(
        `Codegen failed. The agent gets the log and runs it again once the config is fixed: ${rel(logFile)}`,
      )
    }
  }

  const report = path.resolve(cwd, options.report ?? DEFAULT_REPORT)
  markDone(report, [
    ...(install.status === 'done' ? ['install'] : []),
    ...(install.codegen === 'done' ? ['codegen'] : []),
  ])

  let places = ''
  try {
    places = skillPlaces(
      writeSkill({ cwd, agents: options.agents, version }).dirs,
    )
    stdout(`Added the migration skill to ${places}`)
  } catch (error) {
    stdout(`Could not add the skill: ${(error as Error).message}`)
  }

  const prompt = handoffPrompt({
    app: rel(cwd),
    report: existsSync(report) ? rel(report) : undefined,
    install,
  })
  const agent = !options.interactive
    ? null
    : options.agent === undefined
      ? agentCommand(options.env)
      : options.agent
  if (agent) {
    stdout('')
    stdout(`Opening Claude Code in ${root === cwd ? 'this folder' : root}…`)
    return (options.launch ?? defaultLauncher)([agent, prompt], { cwd: root })
  }
  const copied = options.copy?.(prompt) ?? false
  stdout('')
  stdout(
    options.interactive
      ? `Claude Code isn't installed. Open your agent in ${root} and give it this prompt${copied ? ' (copied)' : ''}:`
      : `Give your agent this prompt, from ${root}:`,
  )
  stdout('')
  stdout(`  ${prompt}`)
  return install.status === 'failed' ? 1 : 0
}
