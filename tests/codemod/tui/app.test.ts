/**
 * The interactive mode end to end, in-process: `main` on a temp git repo
 * with a fake terminal, a clock the test moves, and a fake clipboard and
 * opener.
 */
import { DEFAULT_REPORT, cerberusRange, main } from '@cerberus-design/codemod'
import { AUTO_RUN_AT, UI_AT, type System } from '@cerberus-design/codemod/tui'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { FakeTiming, KEYS, fakeTerminal, until } from '../utils/terminal'

const V1 = `import { Thead, FileUploadContent } from '@cerberus-design/react'\n\nexport const A = () => <Thead><FileUploadContent /></Thead>\n`
const CONFIG = `import { createCerberusConfig, createCerberusPreset } from '@cerberus/panda-preset'\n\nexport default createCerberusConfig({\n  presets: [createCerberusPreset()],\n  include: ['./src/**/*.tsx'],\n})\n`
const STYLES = `:root { font-family: var(--font-poppins); }\n`

let dir: string
const write = (file: string, content: string) => {
  const full = path.join(dir, file)
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(full, content)
}
const read = (file: string) => readFileSync(path.join(dir, file), 'utf8')
const git = (...args: string[]) =>
  spawnSync('git', args, { cwd: dir, encoding: 'utf8' })
const commit = () => {
  git('add', '-A')
  git(
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@example.com',
    'commit',
    '-qm',
    'x',
  )
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-tui-'))
  write(
    'package.json',
    JSON.stringify({ dependencies: { '@cerberus-design/react': '^1.9.0' } }),
  )
  write(
    'node_modules/@cerberus-design/react/package.json',
    '{"version":"1.9.2"}',
  )
  write('.gitignore', 'node_modules\n')
  write('src/a.tsx', V1)
  write('src/plain.ts', 'export const x = 1\n')
  write('src/global.css', STYLES)
  write('panda.config.ts', CONFIG)
  git('init', '-q', '-b', 'main')
  commit()
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

interface Session {
  copied: string[]
  opened: string[]
  stdout: string[]
  stderr: string[]
  /** Commands the hand-off ran (fake: they all succeed). */
  ran: string[][]
  /** Agents the hand-off opened. */
  launched: { argv: string[]; cwd: string }[]
}

/** Start `main` in a fake terminal. Returns its pieces and the exit promise. */
function start(
  argv: string[],
  options: {
    cols?: number
    rows?: number
    env?: Record<string, string>
    copy?: boolean
    /** The agent enter opens; none by default. */
    agent?: string | null
  } = {},
) {
  const { stdout, stdin, terminal } = fakeTerminal(options.cols, options.rows)
  const timing = new FakeTiming()
  const session: Session = {
    copied: [],
    opened: [],
    stdout: [],
    stderr: [],
    ran: [],
    launched: [],
  }
  const system: System = {
    copy: (text) => {
      session.copied.push(text)
      return options.copy ?? true
    },
    open: (target) => session.opened.push(target),
    launch: (argv) => session.launched.push({ argv, cwd: dir }),
  }
  const exit = main(argv, {
    cwd: dir,
    env: { COLORTERM: 'truecolor', ...options.env },
    isTTY: true,
    stdout: (text) => session.stdout.push(text),
    stderr: (text) => session.stderr.push(text),
    terminal,
    tui: { timing, system, seed: 7, debug: true, agent: options.agent ?? null },
    // Enter's hand-off never installs or opens anything for real here
    finish: {
      run: async (argv) => {
        session.ran.push(argv)
        return 0
      },
      launch: async (argv, { cwd }) => {
        session.launched.push({ argv, cwd })
        return 0
      },
      copy: (text) => {
        session.copied.push(text)
        return true
      },
    },
  })
  const screen = () => stdout.lastFrame()
  /** Wait for text on screen; fake time moves `step` ms per real 10ms. */
  const waitFor = (text: string | RegExp, step = 100, timeout = 5000) =>
    until(
      () =>
        typeof text === 'string'
          ? screen().includes(text)
          : text.test(screen()),
      () => `${text}\n${screen()}\n${session.stderr.join('\n')}`,
      timeout,
      () => timing.advance(step),
    )
  /** Move the clock and wait for a frame drawn after it. */
  const advance = async (ms: number) => {
    timing.advance(ms)
    const count = stdout.frames.length
    await until(
      () => stdout.frames.length > count,
      () => `a new frame\n${session.stderr.join('\n')}`,
    )
  }
  /** Let fake time run until the app exits, and return its code. */
  const exited = async () => {
    let code: number | undefined
    void exit.then((c) => (code = c))
    await until(
      () => code !== undefined,
      () => `exit\n${screen()}\n${session.stderr.join('\n')}`,
      5000,
      () => timing.advance(100),
    )
    return code
  }
  return {
    exit,
    exited,
    stdin,
    stdout,
    timing,
    session,
    screen,
    waitFor,
    advance,
  }
}

describe('the interactive mode', () => {
  test('scans, takes a selection, runs and sums up', async () => {
    const app = start(['v2'])
    await app.waitFor('enter run')
    const select = app.screen()
    expect(select).toContain('Git tree is clean')
    expect(select).toMatch(/main {2}· {2}[0-9a-f]{7}/)
    expect(select).toContain('@cerberus-design/react 1.9.2        installed')
    expect(select).toContain('4 files scanned')
    expect(select).toContain('1 import Cerberus')
    expect(select).toContain('4 of 4 selected')
    expect(select).toMatch(/v2\/imports .*\s1\s+1\s/)
    expect(select).toContain('enter run')
    // The full splash needs a tall window
    expect(select).toContain('⣿')

    // Toggle v2/config off and back on, then v2/props off
    app.stdin.press(KEYS.down, KEYS.space)
    await app.waitFor('3 of 4 selected')
    app.stdin.press(KEYS.space)
    await app.waitFor('4 of 4 selected')
    // Up from the first row wraps to the last
    app.stdin.press(KEYS.up, KEYS.up, KEYS.space)
    await app.waitFor('3 of 4 selected')
    expect(app.screen()).toMatch(/◇ v2\/props/)
    app.stdin.press('j', 'k')

    app.stdin.press(KEYS.enter)
    await app.waitFor('queued', 5)
    await app.waitFor('ctrl+c stop safely', 5)
    expect(app.screen()).toContain('MIGRATING')

    await app.waitFor('enter start')
    // The last line to fade in
    await app.waitFor('Report saved to')
    const summary = app.screen()
    expect(summary).toContain('Migrated to Cerberus v2')
    expect(summary).toContain('3 files')
    expect(summary).toContain('no errors')
    expect(summary).toContain('LEFT TO SETTLE   1 TODO')
    expect(summary).toContain('Finish with')
    expect(summary).toContain('Finish by hand')
    expect(summary).toContain(`Report saved to ${DEFAULT_REPORT}`)
    expect(summary).toContain('● imports')
    expect(summary).not.toContain('● props')
    expect(read('src/a.tsx')).not.toBe(V1)
    expect(read('panda.config.ts')).toContain(
      "designSystem: '@cerberus-design/react'",
    )
    const report = JSON.parse(read(DEFAULT_REPORT))
    expect(report.transforms).toEqual(['v2/imports', 'v2/config', 'v2/styling'])
    expect(report.dryRun).toBe(false)

    // Summary keys: between the two ways to finish, then the files
    const highlighted = /› +Finish by hand/
    const before = highlighted.test(app.screen())
    app.stdin.press(KEYS.right)
    await app.waitFor(before ? /› +Finish with/ : highlighted)
    app.stdin.press('r')
    await app.waitFor('Opening the report')
    expect(app.session.opened[0]).toBe(path.join(dir, DEFAULT_REPORT))
    app.stdin.press('g')
    await app.waitFor('Opening the guide')
    expect(app.session.opened[1]).toContain('migrating-to-v2')
    app.stdin.press('d')
    await app.waitFor('DIFF')
    expect(app.screen()).toContain('changed')
    expect(app.screen()).toContain('+++ b/')
    app.stdin.press(
      KEYS.down,
      'j',
      KEYS.up,
      'k',
      KEYS.space,
      KEYS.pageDown,
      'b',
      KEYS.pageUp,
    )
    app.stdin.press('q')
    await app.waitFor('enter start')
    app.stdin.press('q')
    expect(await app.exited()).toBe(0)
    expect(app.session.stdout.join('\n')).toStartWith('Finish later with: npx')
    expect(app.session.stderr).toEqual([])
  })

  test('--yes skips the checklist and runs every transform', async () => {
    const app = start(['v2', '--yes', '--report', 'out/report.json'])
    // No checklist to answer: the run starts on its own
    // CI machines run far slower than a laptop
    await app.waitFor('running 4 of 4', 20, 30_000)
    expect(app.screen()).toContain('4 files to scan')
    expect(app.screen()).not.toContain('enter run')
    await app.waitFor('MIGRATING')
    await app.waitFor(/NEXT STEPS|N E X T/)
    await app.waitFor('Report saved to out/report.json')
    app.stdin.press('q')
    expect(await app.exited()).toBe(0)
    expect(existsSync(path.join(dir, DEFAULT_REPORT))).toBe(false)
  }, 60_000)

  test('Claude Code: prepares the app, opens it, then goes on to the checks', async () => {
    const app = start(['v2', '--yes'], { agent: 'claude' })
    await app.waitFor('enter start')
    app.stdin.press(KEYS.enter)
    // The agent (a fake that did nothing) closed: the codemod goes on
    await app.waitFor(/On Cerberus v2|with \d+ open/)
    expect(app.session.ran.slice(0, 3)).toEqual([
      ['npm', 'install', `@cerberus-design/react@${cerberusRange()}`],
      ['npm', 'install', '-D', '@pandacss/dev@^2'],
      ['npx', 'panda', 'codegen', '--clean'],
    ])
    expect(app.session.launched).toHaveLength(1)
    const [launched] = app.session.launched
    expect(launched.argv[0]).toBe('claude')
    expect(launched.argv[1]).toStartWith('Finish the Cerberus v2 migration.')
    expect(launched.argv[1]).toContain(' check`')
    expect(launched.cwd).toBe(dir)
    expect(read('.claude/skills/cerberus-v2-migration/SKILL.md')).toContain(
      'cerberus-v2-migration',
    )
    const steps = JSON.parse(read(DEFAULT_REPORT)).nextSteps
    const done = (id: string) =>
      steps.find((s: { id: string }) => s.id === id)?.done
    expect(done('install')).toBe(true)
    expect(done('codegen')).toBe(true)
    app.stdin.press('q')
    expect(await app.exited()).toBe(0)
  }, 30_000)

  test('without Claude Code, its card prints and copies the prompt', async () => {
    const app = start(['v2', '--yes'])
    await app.waitFor('enter start')
    if (/› +Finish by hand/.test(app.screen())) {
      app.stdin.press(KEYS.left)
      await app.waitFor(/› +Finish with/)
    }
    app.stdin.press(KEYS.enter)
    expect(await app.exited()).toBe(0)
    expect(app.session.launched).toHaveLength(0)
    expect(app.session.copied.at(-1)).toStartWith(
      'Finish the Cerberus v2 migration.',
    )
    expect(app.session.stdout.join('\n')).toContain('Open your agent in')
  }, 30_000)

  // A slow terminal hands over several keys at once: enter takes the highlight
  // that the arrow just moved, not the one still on screen
  test('an arrow and enter in one go start the way the arrow moved to', async () => {
    const app = start(['v2', '--yes'], { agent: 'claude' })
    await app.waitFor('enter start')
    app.stdin.press(KEYS.right, KEYS.enter)
    // The card of the one TODO: the way by hand
    await app.waitFor('src/a.tsx:')
    expect(app.session.launched).toHaveLength(0)
    app.stdin.press('q')
    expect(await app.exited()).toBe(0)
  }, 30_000)

  test('--skill adds the skill once the run is written', async () => {
    write('.cursor/rules.md', 'x\n')
    commit()
    const app = start(['v2', '--yes', '--skill'])
    // CI machines run far slower than a laptop
    await app.waitFor('MIGRATING', 20, 30_000)
    await app.waitFor('Added the migration skill to .claude/skills and')
    app.stdin.press('q')
    expect(await app.exited()).toBe(0)
    expect(
      read('.claude/skills/cerberus-v2-migration/references/rules.md'),
    ).toContain('# TODO rules')
    expect(read('.cursor/skills/cerberus-v2-migration/SKILL.md')).toContain(
      'cerberus-v2-migration',
    )
    expect(existsSync(path.join(dir, '.gemini'))).toBe(false)
  }, 60_000)

  test('--dry-run previews, writes nothing but the report, and prints the diff after', async () => {
    write('dirty.ts', 'export {}\n')
    const app = start(['v2', '--dry-run'], {
      rows: 45,
      env: { FORCE_COLOR: '2' },
    })
    await app.advance(UI_AT + 2500)
    await app.waitFor('preview')
    const select = app.screen()
    // A short window gets the compact splash: the wordmark, no dog
    expect(select).not.toContain('⣿⣿⣿⣿')
    expect(select).toContain('Git tree has 1 uncommitted change')
    expect(select).toContain('dry run: nothing is written')
    expect(app.stdout.lastRaw()).toContain('\x1b[38;5;')
    expect(app.stdout.lastRaw()).not.toContain('\x1b[38;2;')

    // Preview the diff from the checklist
    app.stdin.press('d')
    await app.waitFor('DIFF')
    expect(app.screen()).toContain('preview · 4 transforms')
    app.stdin.press(KEYS.escape)
    await app.waitFor('enter preview')

    app.stdin.press(KEYS.enter)
    await app.waitFor('PREVIEWING')
    await app.waitFor(/NEXT STEPS|N E X T/)
    await app.advance(3000)
    expect(app.screen()).toContain('Previewed the move to Cerberus')
    expect(app.screen()).toContain('would change')
    expect(app.screen()).toContain('Run again without --dry-run')
    app.stdin.press('c')
    app.stdin.press(KEYS.escape)
    expect(await app.exited()).toBe(0)
    expect(read('src/a.tsx')).toBe(V1)
    expect(existsSync(path.join(dir, DEFAULT_REPORT))).toBe(true)
    expect(app.session.stdout.join('\n')).toContain('--- a/src/a.tsx')
  })

  test('a report left by a dry run does not stop the real run', async () => {
    write(DEFAULT_REPORT, '{}')
    const app = start(['v2', '--yes'])
    await app.advance(UI_AT + 2400)
    await app.waitFor('Git tree is clean')
    app.stdin.press('q')
    expect(await app.exited()).toBe(0)
  })

  test('keys pressed during the scan wait for it, and nothing runs', async () => {
    // Enough files that the scan is still going when the keys arrive
    for (let i = 0; i < 200; i++) write(`src/many/f${i}.tsx`, V1)
    commit()
    const app = start(['v2'])
    // The first frame: the scan has only just started
    await app.waitFor('PREFLIGHT', 0)
    app.stdin.press(KEYS.down, KEYS.space, KEYS.enter)
    // CI machines scan far slower than a laptop
    await app.waitFor('enter run', 100, 30_000)
    // The toggle and the run waited: everything is still selected
    expect(app.screen()).toContain('4 of 4 selected')
    expect(app.screen()).not.toContain('MIGRATING')
    expect(read('src/a.tsx')).toBe(V1)
    app.stdin.press('q')
    expect(await app.exited()).toBe(0)
  }, 60_000)

  test('q and ctrl+c quit the checklist without changing anything', async () => {
    const quit = start(['v2'])
    await quit.advance(UI_AT + 2500)
    quit.stdin.press('q')
    expect(await quit.exited()).toBe(0)

    const interrupted = start(['v2'], { rows: 30 })
    await interrupted.advance(UI_AT + 2500)
    // Too short for any splash: the header stands in
    await interrupted.waitFor('cerberus  codemod')
    interrupted.stdin.press(KEYS.ctrlC)
    expect(await interrupted.exited()).toBe(130)
    expect(read('src/a.tsx')).toBe(V1)
  })

  test('ctrl+c stops a run before anything is written', async () => {
    const app = start(['v2', '--transforms', 'imports,styling'])
    // CI machines scan far slower than a laptop
    await app.waitFor('MIGRATING', 20, 30_000)
    app.stdin.press(KEYS.ctrlC)
    await app.waitFor('Stopping after this file', 5)
    // A second ctrl+c changes nothing
    app.stdin.press(KEYS.ctrlC)
    await app.waitFor('Stopped. Nothing was written.', 5)
    expect(await app.exited()).toBe(130)
    expect(read('src/a.tsx')).toBe(V1)
    expect(existsSync(path.join(dir, DEFAULT_REPORT))).toBe(false)
  }, 60_000)

  test('nothing to select, no clipboard and an unwritable report', async () => {
    mkdirSync(path.join(dir, DEFAULT_REPORT))
    const app = start(['v2'], { copy: false })
    await app.advance(UI_AT + 2500)
    await app.waitFor(/needs? a decision\./)
    // Deselect everything: enter does nothing
    for (let i = 0; i < 4; i++) {
      app.stdin.press(KEYS.space, KEYS.down)
      await app.advance(50)
    }
    await app.waitFor('select a transform first')
    app.stdin.press(KEYS.enter)
    await app.advance(100)
    expect(app.screen()).toContain('0 of 4 selected')
    app.stdin.press(KEYS.space, KEYS.enter)
    await app.waitFor('MIGRATING')
    await app.waitFor(/NEXT STEPS|N E X T/)
    await app.advance(3000)
    expect(app.screen()).toContain('Could not write the report')
    expect(app.screen()).not.toContain('open report')
    app.stdin.press('r')
    app.stdin.press(KEYS.ctrlC)
    expect(await app.exited()).toBe(0)
  })

  test('a file that cannot be parsed is listed, and the exit code is 1', async () => {
    write('src/broken.tsx', 'export const = <div\n')
    write('src/broken.css', STYLES)
    commit()
    const app = start(['v2', '--yes'])
    await app.advance(AUTO_RUN_AT)
    await app.waitFor('MIGRATING')
    await app.waitFor(/NEXT STEPS|N E X T/)
    await app.advance(3000)
    expect(app.screen()).toContain('with errors')
    expect(app.screen()).toContain('COULD NOT TRANSFORM')
    expect(app.screen()).toContain('src/broken.tsx')
    app.stdin.press('q')
    expect(await app.exited()).toBe(1)
  })

  test('a failure outside the transforms ends the app with an error', async () => {
    const file = path.join(dir, 'src/a.tsx')
    chmodSync(file, 0o000)
    try {
      // git can't read the file either, so it counts as a change
      const app = start(['v2', '--force'])
      expect(await app.exited()).toBe(1)
      expect(app.session.stderr.join('\n')).toContain('EACCES')
    } finally {
      chmodSync(file, 0o644)
    }
  })

  test('a file that cannot be written: nothing is written, the report says why', async () => {
    // Readable, so the run gets through it, but not writable
    const file = path.join(dir, 'src/a.tsx')
    chmodSync(file, 0o444)
    try {
      const app = start(['v2', '--yes'])
      await app.advance(AUTO_RUN_AT)
      await app.waitFor('MIGRATING')
      await app.waitFor(/NEXT STEPS|N E X T/)
      await app.advance(3000)
      expect(app.screen()).toContain('Wrote nothing')
      expect(app.screen()).toContain('would change')
      expect(app.screen()).toContain('EACCES')
      app.stdin.press('q')
      expect(await app.exited()).toBe(1)
      expect(read('src/a.tsx')).toBe(V1)
      expect(
        readdirSync(path.join(dir, 'src')).filter((f) => f.endsWith('.tmp')),
      ).toEqual([])
      const report = JSON.parse(read(DEFAULT_REPORT))
      expect(report.status).toBe('errors')
      expect(report.written).toBe(false)
      expect(report.errors[0]).toMatchObject({
        file: 'src/a.tsx',
        transform: 'write',
      })
    } finally {
      chmodSync(file, 0o644)
    }
  })

  test('outside git, with an old Cerberus, the preflight warns', async () => {
    rmSync(path.join(dir, '.git'), {
      recursive: true,
      force: true,
      maxRetries: 5,
    })
    write(
      'package.json',
      JSON.stringify({ devDependencies: { '@cerberus/react': '1.4.0' } }),
    )
    rmSync(path.join(dir, 'node_modules'), {
      recursive: true,
      force: true,
      maxRetries: 5,
    })
    const app = start(['v2'])
    await app.advance(UI_AT + 2500)
    await app.waitFor('upgrade first')
    expect(app.screen()).toContain('Not a git repository')
    expect(app.screen()).toContain('no history to undo the changes with')
    expect(app.screen()).toContain('@cerberus/react 1.4.0')
    expect(app.screen()).toContain('upgrade first')
    expect(app.session.stderr).toEqual([])
    app.stdin.press('q')
    expect(await app.exited()).toBe(0)
  })
})
