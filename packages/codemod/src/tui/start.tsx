/** Start the interactive mode on a terminal and wait for it to end. */
import { render } from 'ink'
import { agentCommand } from '../upgrade'
import type { CliOptions } from '../args'
import { gitHead, type GitStatus } from '../git'
import { cerberusPackage } from '../preflight'
import { TRANSFORM_GROUPS } from '../transforms/index'
import { packageVersion, targetVersion } from '../version'
import { App, realTiming, type Outcome, type Timing } from './app'
import { detectColorDepth } from './color'
import { terminalInput } from './input'
import { createSystem, type System } from './system'

export interface Terminal {
  stdin: NodeJS.ReadStream
  stdout: NodeJS.WriteStream
}

export interface TuiEnvironment {
  cwd: string
  env: Record<string, string | undefined>
  terminal: Terminal
  /** `git status` around `cwd`, with the codemod's own reports left out. */
  git: GitStatus
  /** MDX files that import Cerberus, relative: listed, not transformed. */
  unscanned?: string[]
  timing?: Timing
  system?: System
  /** Seeds the ember field and the snarls. Random by default. */
  seed?: number
  /** Write every frame whole, one after another (Ink's debug mode), for tests. */
  debug?: boolean
  /** The agent enter opens; found on PATH by default. */
  agent?: string | null
}

export async function runTui(
  options: CliOptions,
  files: string[],
  environment: TuiEnvironment,
): Promise<Outcome> {
  const { cwd, env, terminal, git } = environment
  const codemod = packageVersion()
  const input = terminalInput(terminal.stdin)
  const app = render(
    <App
      options={options}
      group={TRANSFORM_GROUPS[options.target] ?? options.transforms}
      files={files}
      unscanned={environment.unscanned}
      cwd={cwd}
      preflight={{
        git: {
          repository: git.repository,
          head: git.repository ? gitHead(cwd) : null,
          changes: git.changes.length,
        },
        cerberus: cerberusPackage(cwd),
        files: files.length,
        dryRun: options.dryRun,
        force: options.force,
      }}
      versions={{ codemod, target: targetVersion(codemod) }}
      depth={detectColorDepth(env)}
      seed={environment.seed ?? Math.floor(Math.random() * 1e6) + 1}
      timing={environment.timing ?? realTiming}
      system={environment.system ?? createSystem(process.platform, env)}
      agent={
        environment.agent === undefined ? agentCommand(env) : environment.agent
      }
    />,
    {
      stdin: input.stdin,
      stdout: terminal.stdout,
      exitOnCtrlC: false,
      patchConsole: false,
      // usePlainOutput already chose the TUI from the environment it was
      // given; Ink would decide again from process.env
      interactive: true,
      incrementalRendering: !environment.debug,
      debug: environment.debug,
    },
  )
  try {
    return (await app.waitUntilExit()) as Outcome
  } finally {
    input.close()
  }
}
