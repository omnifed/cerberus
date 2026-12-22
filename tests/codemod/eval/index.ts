/**
 * The migration skill eval (#2898): the codemod, then an agent with the
 * skill, on the `docs/examples` of the `v1.9.0` tag plus the synthetic
 * fixtures in `fixtures/`. It passes when the app type-checks against the
 * current v2 packages with no excluded file, a codemod re-run reports
 * `clean` with no edits, and the v2 fixture is untouched.
 *
 * Not part of `pnpm test`: it runs a real agent, so it's slow, costs tokens
 * and isn't deterministic.
 *
 *   bun codemod/eval/index.ts setup            # prints the app folder and the prompt
 *   (run your agent in that folder with the prompt)
 *   bun codemod/eval/index.ts check <app>
 *   bun codemod/eval/index.ts run [--agent "claude -p"]   # all three
 */
import { TODO_TAG, main, writeSkill } from '@cerberus-design/codemod'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { REPO, createApp, runCodemod, typeCheck } from '../e2e/harness'

const FIXTURES = path.join(import.meta.dir, 'fixtures')
/** Where the fixtures go in the app: inside the codemod's path. */
const FIXTURE_DIR = 'examples/eval'
const TESTS = path.join(REPO, 'tests')
const TSC = path.join(REPO, 'node_modules/.bin/tsc')
const CODEMOD = path.join(REPO, 'packages/codemod/src/bin.ts')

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
    '- No person will answer. For every Ask, apply your recommendation and list it in your hand-off.',
    '- The install step is done (the last commit), and node_modules is linked: skip it.',
    `- styled-system is generated outside this folder. Instead of \`npx panda codegen\`, run \`pnpm --filter tests exec panda codegen --spec\` from ${REPO}.`,
    `- Type-check with \`${TSC} -p . --noEmit\`. There is no build or test script.`,
    `- The codemod isn't published at this version: run it as \`bun ${CODEMOD}\` instead of \`npx @cerberus-design/codemod@<version>\`.`,
    '- Commit nothing: the eval reads the working tree.',
  ].join('\n')
}

/** The app, migrated by the codemod, with the skill added. */
export async function setup(): Promise<string> {
  // The v2 spec file the panda-spec-file fix reads
  execFileSync('pnpm', ['exec', 'panda', 'codegen', '--spec'], {
    cwd: TESTS,
    stdio: 'ignore',
  })
  const app = createApp()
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

export interface CheckResult {
  ok: boolean
  typeErrors: string[]
  todos: string[]
  rerun: { status: string; flags: number; edits: number }
  v2Changed: string[]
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
      v2Changed.length === 0,
    typeErrors,
    todos,
    rerun,
    v2Changed,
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
    const at = rest.indexOf('--agent')
    const agent = (at >= 0 ? rest[at + 1] : 'claude -p').split(' ')
    const app = await setup()
    console.log(`App: ${app}`)
    spawnSync(agent[0], [...agent.slice(1), prompt()], {
      cwd: app,
      stdio: 'inherit',
    })
    const result = await check(app)
    console.log(JSON.stringify(result, null, 2))
    process.exit(result.ok ? 0 : 1)
  } else {
    console.error(
      'Usage: bun codemod/eval/index.ts setup | check <app> | run [--agent "<command>"]',
    )
    process.exit(1)
  }
}
