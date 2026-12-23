/** Runs the guided migration: its screens, and the agent and editors between. */
import { Box, Text, render, useApp, useInput, useWindowSize } from 'ink'
import { useEffect, useReducer } from 'react'
import path from 'node:path'
import { codemodCommand } from '../../guided/command'
import { Session } from '../../guided/session'
import type { Path } from '../../guided/tasks'
import { answersPrompt, handoffPrompt } from '../../finish'
import type { Project } from '../../packages'
import { projectRoot, type AgentId } from '../../skill'
import {
  agentCommand,
  defaultLauncher,
  type Launcher,
  type Runner,
} from '../../upgrade'
import { packageVersion, targetVersion } from '../../version'
import { realTiming, type Timing } from '../app'
import { detectColorDepth, type ColorDepth } from '../color'
import { terminalInput } from '../input'
import { fitHeight, toAnsi } from '../line'
import type { Terminal } from '../start'
import { createSystem, type System } from '../system'
import { doneTitle } from './screens'
import { Guide, type GuideExit } from './guide'

const FPS = 24

export function GuideApp({
  guide,
  depth,
}: {
  guide: Guide
  depth: ColorDepth
}) {
  const { exit } = useApp()
  const { columns, rows } = useWindowSize()
  const [, tick] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    guide.opened(exit)
    const id = setInterval(tick, 1000 / FPS)
    return () => {
      guide.closed()
      clearInterval(id)
    }
  }, [guide, exit])
  useInput((input, key) => {
    guide.key(input, key)
    // Show what the key did now, not on the next tick
    tick()
  })
  const lines = fitHeight(guide.frame({ cols: columns, rows }), rows - 1)
  return (
    <Box flexDirection="column">
      {lines.map((line, i) => (
        // Lines have no identity beyond their row
        // oxlint-disable-next-line react/no-array-index-key
        <Text key={i}>{toAnsi(line, depth) || ' '}</Text>
      ))}
    </Box>
  )
}

export interface GuidedOptions {
  cwd: string
  env: Record<string, string | undefined>
  terminal: Terminal
  stdout: (text: string) => void
  /** How to finish, once chosen. Without it, a screen asks. */
  path?: Path
  /** `choices` opens on the choices. */
  stage?: 'upgrade' | 'choose'
  report?: string
  agents?: AgentId[]
  /** The agent to open; found on PATH when not given. */
  agent?: string | null
  version?: string
  timing?: Timing
  system?: System
  project?: Project | null
  run?: Runner
  launch?: Launcher
  debug?: boolean
}

export async function runGuided(options: GuidedOptions): Promise<number> {
  const { cwd, env, terminal, stdout } = options
  const version = options.version ?? packageVersion()
  const target = targetVersion(version)
  const root = projectRoot(cwd)
  const app = path.relative(root, cwd).split(path.sep).join('/') || '.'
  const command = codemodCommand(version)
  const agent = options.agent === undefined ? agentCommand(env) : options.agent
  const launch = options.launch ?? defaultLauncher
  const session = new Session(cwd, { report: options.report })
  const system = options.system ?? createSystem(process.platform, env)
  const guide = new Guide({
    session,
    app: app === '.' ? path.basename(cwd) : app,
    target,
    version,
    path: options.path,
    stage: options.stage,
    claude: agent !== null,
    env,
    timing: options.timing ?? realTiming,
    system,
    report: options.report,
    agents: options.agents,
    project: options.project,
    run: options.run,
  })

  const show = async (): Promise<GuideExit> => {
    const input = terminalInput(terminal.stdin)
    const ink = render(
      <GuideApp guide={guide} depth={detectColorDepth(env)} />,
      {
        stdin: input.stdin,
        stdout: terminal.stdout,
        exitOnCtrlC: false,
        patchConsole: false,
        interactive: true,
        // Its own screen: what was in the terminal comes back after it
        alternateScreen: !options.debug,
        incrementalRendering: !options.debug,
        debug: options.debug,
      },
    )
    try {
      return (await ink.waitUntilExit()) as GuideExit
    } finally {
      input.close()
    }
  }

  const back = `Come back with: ${command} finish`
  guide.begin()
  for (;;) {
    const exit = await show()
    switch (exit.kind) {
      case 'editor':
        await launch(exit.argv, { cwd })
        break
      case 'agent': {
        const prompt = exit.answers
          ? answersPrompt({ app, command, choices: exit.answers })
          : handoffPrompt({
              app,
              command,
              install: exit.prepared?.install ?? {
                status: 'skipped',
                codegen: 'skipped',
              },
            })
        if (!agent) {
          const copied = system.copy(prompt)
          stdout(
            `Open your agent in ${root} and give it this prompt${copied ? ' (copied)' : ''}:\n\n${prompt}\n\nWhen it's done: ${command} choices`,
          )
          return 0
        }
        stdout(
          `Opening Claude Code in ${root === cwd ? 'this folder' : root}. When you exit it, the codemod goes on from there.`,
        )
        await launch([agent, prompt], { cwd: root })
        guide.afterAgent(Boolean(exit.answers))
        break
      }
      case 'done':
        session.cleanUp()
        stdout(
          `${doneTitle({ result: exit.result, groups: [], settled: 0, automatic: 0, agent: false }, target)}. Not checked: your app's build. ${exit.result.build ? `Run ${exit.result.build}` : 'Run it'}, review the changes with git diff, then commit.`,
        )
        return 0
      case 'error':
        stdout(`${exit.error.message}\n${back}`)
        return 1
      case 'quit':
        stdout(back)
        return 0
    }
  }
}
