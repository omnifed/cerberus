/**
 * The `cerberus-codemod` command. `main` takes its environment as arguments
 * so tests can run it in-process.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { parseCliArgs, usage } from './args'
import { discoverFiles, discoverMdxFiles, findGitRoot } from './discover'
import { gitStatus, porcelainPath, type GitStatus } from './git'
import { importsCerberus } from './preflight'
import { formatDiff, formatSummary } from './output/plain'
import { DEFAULT_REPORT, buildReport, writeReport } from './report'
import { runTransforms } from './run'
import { finish, type FinishOptions } from './finish'
import { check } from './guided/check'
import { CHOICES_FILE } from './guided/choices'
import {
  addChoicesCommand,
  answerCommand,
  listChoices,
} from './guided/commands'
import { codemodCommand } from './guided/command'
import { rootsAfterRun } from './guided/roots'
import { STATE_FILE, Session } from './guided/session'
import type { GuidedOptions } from './tui/guided/start'
import { INSTALL_LOG } from './upgrade'
import { AGENT_PROMPT, skillPlaces, writeSkill, type SkillWrite } from './skill'
import { createSystem } from './tui/system'
import type { Terminal, TuiEnvironment } from './tui/start'
import { packageVersion } from './version'

export { packageVersion } from './version'

export interface CliEnvironment {
  cwd: string
  env: Record<string, string | undefined>
  /** Whether stdout is a terminal. */
  isTTY: boolean
  stdout: (text: string) => void
  stderr: (text: string) => void
  /**
   * The terminal's streams, for the interactive mode. Without them the
   * output is plain.
   */
  terminal?: Terminal
  /** `finish`'s runner, launcher and agent, for tests. */
  finish?: Partial<
    Pick<FinishOptions, 'run' | 'launch' | 'copy' | 'project' | 'write'>
  >
  /** The interactive mode's clock, system and seed, for tests. */
  tui?: Pick<TuiEnvironment, 'timing' | 'system' | 'seed' | 'debug' | 'agent'>
}

/**
 * Plain output with no animation: forced by `--plain`, and automatic when
 * stdout isn't a terminal or `CI` or `NO_COLOR` is set.
 */
export function usePlainOutput(
  plain: boolean,
  environment: Pick<CliEnvironment, 'env' | 'isTTY'>,
): boolean {
  const { env, isTTY } = environment
  return plain || !isTTY || Boolean(env.CI) || env.NO_COLOR !== undefined
}

const MAX_LISTED_CHANGES = 10

/**
 * `git status` without the codemod's own files, so a report left by a dry run,
 * or a migration stopped halfway, doesn't stop the next run.
 */
function withoutReports(git: GitStatus, cwd: string, report?: string) {
  const root = findGitRoot(cwd) ?? cwd
  const reports = new Set(
    [DEFAULT_REPORT, report, CHOICES_FILE, STATE_FILE, INSTALL_LOG]
      .filter((file): file is string => Boolean(file))
      .map((file) => path.resolve(cwd, file)),
  )
  return {
    ...git,
    changes: git.changes.filter(
      (line) => !reports.has(path.resolve(root, porcelainPath(line))),
    ),
  }
}

/** The MDX files under `paths` that import Cerberus, relative to `cwd`. */
export function cerberusMdx(paths: string[], cwd: string): string[] {
  return discoverMdxFiles(paths, cwd)
    .filter((file) => importsCerberus(readFileSync(file, 'utf8')))
    .map((file) => path.relative(cwd, file).split(path.sep).join('/'))
}

export async function main(
  argv: string[],
  environment: CliEnvironment,
): Promise<number> {
  const { cwd, stdout, stderr } = environment
  const parsed = parseCliArgs(argv)
  if (parsed.kind === 'help') {
    stdout(usage())
    return 0
  }
  if (parsed.kind === 'version') {
    stdout(packageVersion())
    return 0
  }
  if (parsed.kind === 'error') {
    stderr(`${parsed.message}\n\n${usage()}`)
    return 1
  }
  if (parsed.kind === 'skill') {
    try {
      const { dirs } = writeSkill({ cwd, agents: parsed.agents })
      stdout(
        [
          `Added the Cerberus v2 migration skill to ${skillPlaces(dirs)}.`,
          `Tell your agent: "${AGENT_PROMPT}".`,
        ].join('\n'),
      )
      return 0
    } catch (error) {
      stderr(`Could not write the skill: ${(error as Error).message}`)
      return 1
    }
  }
  /** The guided screens, when there is a terminal to draw them on. */
  const guided = async (
    more: Partial<GuidedOptions>,
  ): Promise<number | null> => {
    if (!environment.terminal || usePlainOutput(false, environment)) return null
    const { runGuided } = await import('./tui/guided/start')
    return runGuided({
      cwd,
      env: environment.env,
      terminal: environment.terminal,
      stdout,
      timing: environment.tui?.timing,
      system: environment.tui?.system,
      debug: environment.tui?.debug,
      agent: environment.tui?.agent,
      run: environment.finish?.run,
      launch: environment.finish?.launch,
      project: environment.finish?.project,
      ...more,
    })
  }
  if (parsed.kind === 'finish') {
    const { agents, report } = parsed
    if (!new Session(cwd, { report }).started) {
      const command = codemodCommand()
      stderr(
        [
          'The codemod hasn’t changed this app yet, and upgrading the packages first would break it.',
          `Run it here first: ${command} v2`,
          `Already ran it, with nothing to flag? Run ${command} v2 --report ${DEFAULT_REPORT}, then finish again.`,
        ].join('\n'),
      )
      return 1
    }
    return (
      (await guided({ agents, report })) ??
      finish({
        cwd,
        env: environment.env,
        stdout,
        agents,
        report,
        interactive: Boolean(environment.terminal),
        copy: (text) =>
          createSystem(process.platform, environment.env).copy(text),
        ...environment.finish,
      })
    )
  }
  if (parsed.kind === 'check') {
    const { text } = await check(new Session(cwd, { report: parsed.report }))
    stdout(text)
    return 0
  }
  if (parsed.kind === 'choices-add') {
    return addChoicesCommand(cwd, parsed.file, { stdout, stderr })
  }
  if (parsed.kind === 'choices' || parsed.kind === 'choices-answer') {
    const session = new Session(cwd)
    if (parsed.kind === 'choices-answer') {
      return answerCommand(session, parsed, { stdout, stderr })
    }
    return (await guided({ stage: 'choose' })) ?? listChoices(session, stdout)
  }
  const { options } = parsed

  let files: string[]
  let unscanned: string[]
  try {
    files = discoverFiles(options.paths, cwd)
    unscanned = cerberusMdx(options.paths, cwd)
  } catch (error) {
    stderr((error as Error).message)
    return 1
  }

  const plain =
    usePlainOutput(options.plain, environment) || !environment.terminal
  let git: GitStatus | undefined
  if (!options.dryRun) {
    git = withoutReports(gitStatus(cwd), cwd, options.report)
    if (git.repository && git.changes.length && !options.force) {
      const listed = git.changes.slice(0, MAX_LISTED_CHANGES)
      const more = git.changes.length - listed.length
      stderr(
        [
          'The git tree has uncommitted changes. Commit or stash them first, so you can review and undo the codemod with git:',
          ...listed.map((line) => `  ${line}`),
          ...(more > 0 ? [`  …and ${more} more`] : []),
          '',
          'Run with --force to go ahead anyway, or --dry-run to only preview.',
        ].join('\n'),
      )
      return 1
    }
    // The interactive mode shows this in its preflight
    if (!git.repository && plain) {
      stderr(
        'Not a git repository: there is no git history to undo the changes with.',
      )
    }
  }

  if (!plain) {
    // Loaded only for a terminal: plain runs never pay for Ink and React
    const { runTui } = await import('./tui/start')
    const outcome = await runTui(options, files, {
      unscanned,
      cwd,
      env: environment.env,
      terminal: environment.terminal as Terminal,
      git: git ?? withoutReports(gitStatus(cwd), cwd, options.report),
      ...environment.tui,
    })
    if (outcome.after) stdout(outcome.after)
    if (outcome.error) stderr(outcome.error.message)
    // Enter on the summary: the guided part goes on
    if (outcome.handoff) {
      return (await guided({
        agents: options.agents,
        report: options.report,
        path: outcome.handoff.path,
        agent: outcome.handoff.agent,
      })) as number
    }
    return outcome.code
  }

  const result = runTransforms({
    unscanned,
    files,
    transforms: options.transforms,
    cwd,
    write: !options.dryRun,
  })

  result.rootless = await rootsAfterRun(result, { files, cwd })

  if (options.dryRun && result.changed.length) stdout(formatDiff(result))
  // Only with the changes written: the skill finishes what the run started
  let skill: SkillWrite | { error: string } | undefined
  if (options.skill && !options.dryRun && !result.unwritten) {
    try {
      skill = writeSkill({ cwd, agents: options.agents })
    } catch (error) {
      skill = { error: (error as Error).message }
    }
  }
  stdout(formatSummary(result, options, skill))

  if (options.report) {
    const shown = writeReport(
      cwd,
      options.report,
      buildReport(result, options, packageVersion()),
    )
    stdout(`Report: ${shown}`)
  }

  return result.errors.length ? 1 : 0
}
