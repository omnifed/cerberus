/**
 * The migration skill eval (#2898): the codemod, then an agent with the
 * skill, on the `docs/examples` of the `v1.9.0` tag plus the synthetic
 * fixtures in `fixtures/`. It passes when the app type-checks against the
 * current v2 packages with no excluded file, a codemod re-run reports
 * `clean` with no edits and no part that will crash, and the v2 fixture and
 * the parts whose root is elsewhere are untouched.
 *
 * Not part of `pnpm test`: it runs a real agent, so it's slow, costs tokens
 * and isn't deterministic.
 *
 *   bun codemod/eval/index.ts setup            # prints the app folder and the prompt
 *   (run your agent in that folder with the prompt)
 *   bun codemod/eval/index.ts check <app>
 *   bun codemod/eval/index.ts run [--agent "<command>"] [--model <id>] [--out <file>]
 *
 * `run` does all three, answers the choices the agent left with the option
 * each recommends (as a person would on the codemod's screen), and measures the
 * agent: cost, time, requests, tokens
 * and the largest context (`metrics.ts`). `EVAL_CODEMOD` points the agent at
 * another copy of the codemod's `src/bin.ts`, to measure an older one.
 */
import { Session, TODO_TAG, main, writeSkill } from '@cerberus-design/codemod'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import { REPO, createApp, runCodemod, typeCheck } from '../e2e/harness'
import { readMetrics, type AgentMetrics } from './metrics'

const FIXTURES = path.join(import.meta.dir, 'fixtures')
/** Where the fixtures go in the app: inside the codemod's path. */
const FIXTURE_DIR = 'examples/eval'
const TESTS = path.join(REPO, 'tests')
const TSC = path.join(REPO, 'node_modules/.bin/tsc')
const CODEMOD =
  process.env.EVAL_CODEMOD ?? path.join(REPO, 'packages/codemod/src/bin.ts')

/** Claude Code without a person: streams its messages, so they can be counted. */
const AGENT = (model: string) => [
  'claude',
  '-p',
  '--model',
  model,
  '--output-format',
  'stream-json',
  '--verbose',
  '--permission-mode',
  'acceptEdits',
  '--allowedTools',
  'Bash,Read,Edit,Write,Glob,Grep,Skill',
  // --allowedTools takes every value up to here: the prompt comes after
  '--',
]

const git = (app: string, ...args: string[]) =>
  execFileSync('git', args, { cwd: app, encoding: 'utf8' })
const commit = (app: string, message: string) => {
  git(app, 'add', '-A')
  git(
    app,
    '-c',
    'user.name=eval',
    '-c',
    'user.email=eval@example.com',
    'commit',
    '-qm',
    message,
  )
}

/** What the agent is told: the user's words, then what's special here. */
export function prompt(): string {
  return [
    'Finish the Cerberus v2 migration',
    '',
    'Notes for this run (an automated eval):',
    '- No person will answer. For a blocker, take the safest way on and say so in your last message.',
    '- The install step is done (the last commit), and node_modules is linked: skip it.',
    `- styled-system is generated outside this folder. Instead of \`npx panda codegen\`, run \`pnpm --filter tests exec panda codegen --spec\` from ${REPO}.`,
    '- There is no build or test script.',
    `- The codemod isn't published at this version: run it as \`bun ${CODEMOD}\` instead of \`npx @cerberus-design/codemod@<version>\`.`,
    '- Commit nothing: the eval reads the working tree.',
  ].join('\n')
}

/**
 * An app has TypeScript in its own node_modules, and `check` runs it from
 * there. The link to the tests' folder has none: link each package, and it.
 */
function linkModules(app: string) {
  const modules = path.join(app, 'node_modules')
  unlinkSync(modules)
  mkdirSync(path.join(modules, '.bin'), { recursive: true })
  const from = path.join(TESTS, 'node_modules')
  for (const name of readdirSync(from)) {
    if (name === '.bin') continue
    symlinkSync(path.join(from, name), path.join(modules, name))
  }
  symlinkSync(
    path.join(REPO, 'node_modules/typescript'),
    path.join(modules, 'typescript'),
  )
  symlinkSync(TSC, path.join(modules, '.bin/tsc'))
}

/** The app, migrated by the codemod, with the skill added. */
export async function setup(): Promise<string> {
  // The v2 spec file the panda-spec-file fix reads
  execFileSync('pnpm', ['exec', 'panda', 'codegen', '--spec'], {
    cwd: TESTS,
    stdio: 'ignore',
  })
  const app = createApp()
  linkModules(app)
  cpSync(FIXTURES, path.join(app, FIXTURE_DIR), { recursive: true })
  writeFileSync(path.join(app, '.gitignore'), 'node_modules\n')
  git(app, 'init', '-q', '-b', 'main')
  commit(app, 'v1')
  const first = await runCodemod(app)
  if (first.code !== 0) throw new Error(`codemod failed: ${first.stderr}`)
  commit(app, 'codemod')
  // What the person approves: the printed install step
  const pkg = JSON.parse(readFileSync(path.join(app, 'package.json'), 'utf8'))
  pkg.dependencies['@cerberus-design/react'] = '^2.0.0'
  pkg.devDependencies = { '@pandacss/dev': '^2.0.0' }
  writeFileSync(
    path.join(app, 'package.json'),
    `${JSON.stringify(pkg, null, 2)}\n`,
  )
  commit(app, 'install')
  writeSkill({ cwd: app, agents: ['claude'] })
  return app
}

/**
 * What a person does on the Choices screen, with the recommended option of
 * each. Returns the answers, and how many spots an agent would still have to do.
 */
export function answerChoices(app: string): {
  answers: string[]
  left: number
} {
  const session = new Session(app)
  const answers: string[] = []
  let left = 0
  for (const choice of session.openChoices()) {
    const [option] = choice.options
    left += session.answer(choice, option).left
    answers.push(`${choice.id}: ${option.id}`)
  }
  return { answers, left }
}

export interface CheckResult {
  ok: boolean
  typeErrors: string[]
  todos: string[]
  rerun: { status: string; flags: number; edits: number }
  v2Changed: string[]
  /** Parts with no root around them, and files with nothing to fix in them. */
  crashes: string[]
  rootsChanged: string[]
}

function files(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
}

export async function check(app: string): Promise<CheckResult> {
  const typeErrors = typeCheck(app).map(
    (e) => `${e.file}:${e.line} ${e.code} ${e.message.split('\n')[0]}`,
  )
  const todos = files(path.join(app, 'examples')).filter((file) =>
    readFileSync(path.join(app, 'examples', file), 'utf8').includes(TODO_TAG),
  )
  let out = ''
  await main(
    ['v2', 'examples', '--plain', '--dry-run', '--report', 'eval-rerun.json'],
    {
      cwd: app,
      env: {},
      isTTY: false,
      stdout: (text) => (out += text),
      stderr: (text) => (out += text),
    },
  )
  const report = JSON.parse(
    readFileSync(path.join(app, 'eval-rerun.json'), 'utf8'),
  )
  const v2 = path.join(FIXTURES, 'v2')
  const v2Changed = files(v2).filter(
    (file) =>
      readFileSync(path.join(v2, file), 'utf8') !==
      readFileSync(path.join(app, FIXTURE_DIR, 'v2', file), 'utf8'),
  )
  const crashes = report.rootless
    .filter((spot: { verdict: string }) => spot.verdict === 'crash')
    .map((s: { file: string; line: number }) => `${s.file}:${s.line}`)
  // The setup commits the codemod's output before the agent starts
  const rootsChanged = git(
    app,
    'diff',
    '--name-only',
    'HEAD',
    '--',
    ...['app/profile', 'src'].map((at) => `${FIXTURE_DIR}/roots/${at}`),
  )
    .split('\n')
    .filter(Boolean)
  const rerun = {
    status: report.status,
    flags: report.summary.flags,
    edits: report.summary.edits,
  }
  return {
    ok:
      typeErrors.length === 0 &&
      todos.length === 0 &&
      rerun.status === 'clean' &&
      rerun.edits === 0 &&
      v2Changed.length === 0 &&
      crashes.length === 0 &&
      rootsChanged.length === 0,
    typeErrors,
    todos,
    rerun,
    v2Changed,
    crashes,
    rootsChanged,
  }
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2)
  if (command === 'setup') {
    const app = await setup()
    console.log(`App: ${app}\n\nPrompt:\n${prompt()}`)
  } else if (command === 'check' && rest[0]) {
    const result = await check(path.resolve(rest[0]))
    console.log(JSON.stringify(result, null, 2))
    process.exit(result.ok ? 0 : 1)
  } else if (command === 'run') {
    const option = (name: string) => {
      const at = rest.indexOf(name)
      return at >= 0 ? rest[at + 1] : undefined
    }
    const agent =
      option('--agent')?.split(' ') ??
      AGENT(option('--model') ?? 'claude-opus-5-5')
    const app = await setup()
    console.log(`App: ${app}`)
    const started = Date.now()
    const run = spawnSync(agent[0], [...agent.slice(1), prompt()], {
      cwd: app,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
      maxBuffer: 1024 * 1024 * 1024,
    })
    const metrics: AgentMetrics = readMetrics(run.stdout, Date.now() - started)
    // An agent that never started leaves the app as it was: don't score that
    if (run.error || (!option('--agent') && metrics.requests === 0)) {
      console.error(
        `The agent didn't run (exit ${run.status}): ${run.error?.message ?? 'no requests'}`,
      )
      process.exit(2)
    }
    // The agent leaves the choices to the codemod's own screen
    const choices = answerChoices(app)
    const result = { ...(await check(app)), choices, app, metrics }
    const json = JSON.stringify(result, null, 2)
    console.log(json)
    const out = option('--out')
    if (out) {
      writeFileSync(out, `${json}\n`)
      writeFileSync(`${out}.stream.jsonl`, run.stdout)
    }
    process.exit(result.ok ? 0 : 1)
  } else {
    console.error(
      'Usage: bun codemod/eval/index.ts setup | check <app> | run [--agent "<command>"] [--model <id>] [--out <file>]',
    )
    process.exit(1)
  }
}
