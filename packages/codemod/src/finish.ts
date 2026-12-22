/**
 * `cerberus-codemod finish` without its screens: it upgrades the packages,
 * runs codegen, applies what has one right answer, adds the migration skill
 * and opens Claude Code, or prints the prompt for any agent. With a terminal
 * the guided screens do the same work (`tui/guided`).
 */
import path from 'node:path'
import type { Choice } from './guided/choices'
import { codemodCommand } from './guided/command'
import { Session } from './guided/session'
import { prepare } from './guided/tasks'
import type { Project } from './packages'
import { AGENT_PROMPT, projectRoot, type AgentId } from './skill'
import {
  agentCommand,
  defaultLauncher,
  type InstallOutcome,
  type Launcher,
  type Runner,
} from './upgrade'
import { packageVersion } from './version'

/** The message the agent starts with. */
export function handoffPrompt(options: {
  /** The app's folder, relative to where the agent runs (`.` or `apps/admin`). */
  app: string
  /** The codemod's command, for `check` and `choices add`. */
  command: string
  install: InstallOutcome
}): string {
  const { install, command } = options
  const lines = [`${AGENT_PROMPT}.`]
  if (options.app !== '.') lines.push(`The app is ${options.app}.`)
  if (install.status === 'failed') {
    lines.push(
      `The package upgrade failed (${install.error}). Its output is in ${install.log}: fix that first.`,
    )
  } else if (install.codegen === 'failed') {
    lines.push(
      `The packages are upgraded, but panda codegen failed. Its output is in ${install.log}: fix that first.`,
    )
  }
  lines.push(
    `Start with \`${command} check\` in the app folder: it lists everything left for you.`,
  )
  return lines.join(' ')
}

/** The message for answers the codemod couldn't apply itself. */
export function answersPrompt(options: {
  app: string
  command: string
  choices: Choice[]
}): string {
  const places = (choice: Choice) =>
    choice.sites.map((site) => `${site.file}:${site.line}`).join(', ')
  return [
    `Apply these answers for the Cerberus v2 migration${options.app === '.' ? '' : ` in ${options.app}`}, and nothing else.`,
    ...options.choices.map((choice) => {
      const option = choice.options.find((o) => o.id === choice.answer)
      return `- ${choice.title}: ${option?.label}. ${option?.note ?? ''} At ${places(choice)}.`
    }),
    `Delete the TODO(cerberus-v2) comment of each spot you change. Then run \`${options.command} check\` in the app folder, and fix any type error you caused.`,
  ].join('\n')
}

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
 * Prepares the app and opens the agent. Resolves the exit code: the agent's
 * when it opened one.
 */
export async function finish(options: FinishOptions): Promise<number> {
  const { cwd, stdout } = options
  const root = projectRoot(cwd)
  const app = path.relative(root, cwd).split(path.sep).join('/') || '.'
  const version = options.version ?? packageVersion()
  const session = new Session(cwd, { report: options.report })
  const { install } = await prepare(session, {
    cwd,
    path: 'agent',
    version,
    project: options.project,
    report: options.report,
    agents: options.agents,
    run: options.run,
    say: stdout,
    onOutput: options.write ?? ((chunk) => stdout(chunk.replace(/\n$/, ''))),
  })

  const command = codemodCommand(version)
  const prompt = handoffPrompt({ app, command, install })
  const agent = !options.interactive
    ? null
    : options.agent === undefined
      ? agentCommand(options.env)
      : options.agent
  if (agent) {
    stdout('')
    stdout(`Opening Claude Code in ${root === cwd ? 'this folder' : root}…`)
    const code = await (options.launch ?? defaultLauncher)([agent, prompt], {
      cwd: root,
    })
    session.reload()
    const open = session.openChoices().length
    if (open) stdout(`${open} open: ${command} choices`)
    return code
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
  stdout('')
  stdout(`Or finish by hand: ${command} finish, in a terminal.`)
  return install.status === 'failed' ? 1 : 0
}
