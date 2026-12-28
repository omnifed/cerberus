/**
 * The work the codemod does by itself, as a list of tasks: the upgrade before
 * a person or an agent starts, and the checks at the end. The TUI draws the
 * tasks; `finish` without a terminal prints them.
 */
import { existsSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Project } from '../packages'
import { DEFAULT_REPORT } from '../report'
import { projectRoot, skillPlaces, writeSkill, type AgentId } from '../skill'
import {
  INSTALL_LOG,
  defaultRunner,
  markDone,
  plainOutput,
  planFinish,
  shownCommand,
  type InstallOutcome,
  type Runner,
} from '../upgrade'
import { findFormatter, formatCommands } from './format'
import type { Session, VerifyResult } from './session'
import type { TypeError } from './typecheck'

export type TaskStatus = 'waiting' | 'running' | 'done' | 'failed' | 'skipped'

export interface Task {
  id: string
  title: string
  status: TaskStatus
  /** What it found or did: `27 applied`. */
  detail?: string
}

export interface TaskHooks {
  /** A task changed. */
  onTask?: (task: Task) => void
  /** A line for the plain output. */
  say?: (text: string) => void
  /** Raw output of the commands, as it arrives. */
  onOutput?: (chunk: string) => void
}

export interface TaskOptions extends TaskHooks {
  cwd: string
  version?: string
  run?: Runner
  /** Stops before the next task. */
  stop?: AbortSignal
  /** Stops the running command too. */
  kill?: AbortSignal
  project?: Project | null
}

const count = (n: number, word: string, many = `${word}s`) =>
  `${n.toLocaleString('en-US')} ${n === 1 ? word : many}`

export type Path = 'agent' | 'hand'

/** The tasks before a person or an agent starts, in order. */
export const prepareTasks = (path: Path): Task[] =>
  [
    ['baseline', 'Note the type errors v1 already has'],
    ['install', 'Upgrade the packages'],
    ['codegen', 'Run panda codegen'],
    ['alias', 'Point styled-system/* at your folder'],
    ['fixes', 'Fix every TODO with one right answer'],
    ['behavior', 'Keep v1’s behavior where v2 changed it'],
    ['types', 'Type-check against v2'],
    ...(path === 'agent' ? [['skill', 'Add the migration skill']] : []),
  ].map(([id, title]) => ({ id, title, status: 'waiting' }))

export const verifyTasks = (): Task[] => [
  { id: 'format', title: 'Format the changed files', status: 'waiting' },
  { id: 'codegen', title: 'Run panda codegen', status: 'waiting' },
  {
    id: 'verify',
    title: 'Type-check, and run the codemod again',
    status: 'waiting',
  },
]

export interface Prepared {
  install: InstallOutcome
  /** Parts that will throw: no root around them. */
  crashes: number
  /** New type errors, or null when they couldn't be checked. */
  types: TypeError[] | null
  /** Where the skill went: `.claude/skills`. */
  skill: string
}

type Update = (id: string, status: TaskStatus, detail?: string) => void

function updater(tasks: Task[], { onTask, stop }: TaskOptions): Update {
  return (id, status, detail) => {
    if (status === 'running') stop?.throwIfAborted()
    const task = tasks.find((t) => t.id === id)
    if (!task) return
    task.status = status
    task.detail = detail
    onTask?.({ ...task })
  }
}

/** Runs commands one after another; the first failure stops them. */
async function runAll(
  commands: string[][],
  cwd: string,
  options: TaskOptions,
  log: { text: string },
): Promise<string | null> {
  for (const argv of commands) {
    options.say?.(`$ ${shownCommand(argv)}`)
    log.text += `$ ${shownCommand(argv)}\n`
    const code = await (options.run ?? defaultRunner)(argv, {
      cwd,
      signal: options.kill,
      onOutput: (chunk) => {
        log.text += plainOutput(chunk)
        options.onOutput?.(chunk)
      },
    })
    if (code !== 0) return `${shownCommand(argv)} exited ${code}`
  }
  return null
}

/**
 * Everything up to the first decision. Safe to run again: it skips what is
 * done, so it is also how a stopped migration resumes and a failed install
 * is retried.
 */
export async function prepare(
  session: Session,
  options: TaskOptions & {
    path: Path
    report?: string
    agents?: AgentId[]
  },
): Promise<Prepared> {
  const { cwd, version } = options
  const update = updater(prepareTasks(options.path), options)
  const root = projectRoot(cwd)
  const rel = (file: string) =>
    path.relative(root, file).split(path.sep).join('/') || '.'
  const plan = planFinish(cwd, { project: options.project, version })
  const log = { text: '' }
  const logFile = path.join(cwd, INSTALL_LOG)
  let install: InstallOutcome = {
    status: 'skipped',
    reason: plan.skipped,
    codegen: 'skipped',
  }

  // Before the upgrade: v1's types are gone after it
  if (session.state.baseline) {
    update('baseline', 'done', count(session.state.baseline.length, 'error'))
  } else if (!plan.changes) {
    update('baseline', 'skipped', plan.skipped)
  } else {
    update('baseline', 'running')
    const { baseline, baselineError } = await session.recordBaseline()
    if (baseline) update('baseline', 'done', count(baseline.length, 'error'))
    else update('baseline', 'skipped', baselineError)
  }

  if (!plan.changes) update('install', 'skipped', plan.skipped)
  else {
    update('install', 'running', plan.changes.manager)
    options.say?.(
      'Upgrading the packages (Panda CSS v2 needs Node 22 or newer)',
    )
    for (const change of plan.files) {
      writeFileSync(change.file, change.content)
      options.say?.(`  ${rel(change.file)}: ${change.what}`)
    }
    const failed = await runAll(plan.install, plan.dir, options, log)
    if (failed) {
      writeFileSync(logFile, log.text)
      install = {
        status: 'failed',
        error: failed,
        log: rel(logFile),
        codegen: 'skipped',
      }
      options.say?.(
        `The upgrade failed (${failed}). Its log is ${rel(logFile)}`,
      )
      update('install', 'failed', failed)
    } else {
      install = { status: 'done', codegen: 'skipped' }
      update('install', 'done', plan.changes.manager)
    }
  }

  if (install.status === 'failed') {
    update('codegen', 'skipped', 'needs the upgrade')
  } else if (!plan.codegen) {
    update('codegen', 'skipped', 'no Panda config here')
  } else {
    update('codegen', 'running')
    const failed = await runAll([plan.codegen], cwd, options, log)
    install.codegen = failed ? 'failed' : 'done'
    if (failed) {
      writeFileSync(logFile, log.text)
      install.log = rel(logFile)
      options.say?.(`Codegen failed. Its log is ${rel(logFile)}`)
    }
    update('codegen', failed ? 'failed' : 'done', failed ?? undefined)
  }
  update('alias', 'running')
  const alias = session.addAlias()
  update('alias', alias.status === 'unsure' ? 'skipped' : 'done', alias.detail)
  if (alias.status === 'added') {
    options.say?.('Added the styled-system/* path to tsconfig.json')
  }

  markDone(path.resolve(cwd, options.report ?? DEFAULT_REPORT), [
    ...(install.status === 'done' ? ['install'] : []),
    ...(install.codegen === 'done' ? ['codegen'] : []),
    ...(alias.status === 'unsure' ? [] : ['aliases']),
  ])

  update('fixes', 'running')
  const applied = await session.applyCertain((done) =>
    update('fixes', 'running', `${done} so far`),
  )
  const left = session.sites().length
  const skipped = session.openSkipped().length
  const choices = session.openChoices().length
  update(
    'fixes',
    'done',
    [
      `${applied} fixed`,
      ...(left ? [`${left} left`] : []),
      ...(choices ? [count(choices, 'choice')] : []),
      ...(skipped ? [`${skipped} skipped`] : []),
    ].join('  ·  '),
  )
  options.say?.(`Fixed ${count(applied, 'TODO')} with one right answer`)

  update('behavior', 'running')
  const { kept } = await session.searchBehavior()
  const crashes = (await session.findRoots()).length
  const looks = session.state.looks.length
  update(
    'behavior',
    'done',
    [
      `${kept} kept`,
      `${looks} to look at`,
      ...(crashes ? [`${crashes} will crash`] : []),
    ].join('  ·  '),
  )
  if (crashes) {
    options.say?.(
      `${count(crashes, 'part')} will crash: no root around ${crashes === 1 ? 'it' : 'them'}. \`check\` lists ${crashes === 1 ? 'it' : 'them'}`,
    )
  }

  let types: TypeError[] | null = null
  if (install.status === 'failed') {
    update('types', 'skipped', 'needs the upgrade')
  } else {
    update('types', 'running')
    const result = await session.typeErrors()
    if ('errors' in result) {
      types = result.errors
      update('types', 'done', count(types.length, 'new error'))
    } else update('types', 'skipped', result.unavailable)
  }

  let skill = ''
  if (options.path === 'agent') {
    update('skill', 'running')
    try {
      skill = skillPlaces(
        writeSkill({ cwd, agents: options.agents, version }).dirs,
      )
      options.say?.(`Added the migration skill to ${skill}`)
      update('skill', 'done', skill)
    } catch (error) {
      const message = (error as Error).message
      options.say?.(`Could not add the skill: ${message}`)
      update('skill', 'failed', message)
    }
  }
  return { install, crashes, types, skill }
}

/** The final checks: the same for both paths, always run by the codemod. */
export async function verify(
  session: Session,
  options: TaskOptions,
): Promise<VerifyResult> {
  const { cwd } = options
  const update = updater(verifyTasks(), options)
  const log = { text: '' }

  const formatter = findFormatter(cwd)
  const files = [
    ...new Set([...session.migrated, ...session.state.touched]),
  ].filter((file) => existsSync(path.resolve(cwd, file)))
  if (!formatter) {
    update('format', 'skipped', 'no formatter config found')
  } else if (!files.length) update('format', 'skipped', 'nothing changed')
  else {
    update('format', 'running', formatter.name)
    const failed = await runAll(
      formatCommands(formatter, files),
      cwd,
      {
        ...options,
        // The command line would list every file
        say: undefined,
      },
      log,
    )
    options.say?.(
      failed
        ? `${formatter.name} failed`
        : `Formatted ${count(files.length, 'file')} with ${formatter.name}`,
    )
    update(
      'format',
      failed ? 'failed' : 'done',
      failed
        ? `${formatter.name} failed`
        : `${formatter.name}  ·  ${count(files.length, 'file')}`,
    )
  }

  const { codegen } = planFinish(cwd, {
    project: options.project,
    version: options.version,
  })
  if (!codegen) update('codegen', 'skipped', 'no Panda config here')
  else {
    update('codegen', 'running')
    const failed = await runAll([codegen], cwd, options, log)
    update('codegen', failed ? 'failed' : 'done', failed ?? undefined)
  }

  update('verify', 'running')
  let shown = -1
  const result = await session.verify((part) => {
    const percent = Math.floor(part * 100)
    if (percent === shown) return
    shown = percent
    update('verify', 'running', `codemod ${percent}%`)
  })
  update(
    'verify',
    'done',
    [
      result.types
        ? count(result.types.length, 'new type error')
        : `types not checked (${result.typesError})`,
      `${count(result.edits, 'edit')} left`,
      ...(result.crashes.length ? [`${result.crashes.length} will crash`] : []),
    ].join('  ·  '),
  )
  return result
}
