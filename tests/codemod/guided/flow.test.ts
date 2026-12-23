/**
 * Both ways to finish, end to end in a fake terminal: `finish` on an app the
 * codemod has run on. Installs, editors and the agent are fakes; edits are real.
 */
import { main } from '@cerberus-design/codemod'
import type { System } from '@cerberus-design/codemod/tui'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { FakeTiming, KEYS, fakeTerminal, until } from '../utils/terminal'
import { migrated, type App } from './utils'

let app: App
beforeEach(async () => {
  app = await migrated()
})
afterEach(() => app.remove())

function start(
  argv: string[],
  options: {
    agent?: string | null
    cols?: number
    rows?: number
    env?: Record<string, string>
    /** What the agent or a terminal editor does while it has the screen. */
    launch?: (argv: string[]) => void
    run?: (argv: string[]) => number
  } = {},
) {
  const { stdout, stdin, terminal } = fakeTerminal(options.cols, options.rows)
  const timing = new FakeTiming()
  const log = {
    out: [] as string[],
    opened: [] as string[],
    launched: [] as string[][],
    ran: [] as string[][],
  }
  const system: System = {
    copy: () => true,
    open: (target) => log.opened.push(target),
    launch: (command) => log.launched.push(command),
  }
  const exit = main(argv, {
    cwd: app.dir,
    env: { COLORTERM: 'truecolor', EDITOR: 'code', ...options.env },
    isTTY: true,
    stdout: (text) => log.out.push(text),
    stderr: (text) => log.out.push(text),
    terminal,
    tui: { timing, system, debug: true, agent: options.agent ?? null },
    finish: {
      run: async (command) => {
        log.ran.push(command)
        return options.run?.(command) ?? 0
      },
      launch: async (command) => {
        log.launched.push(command)
        options.launch?.(command)
        return 0
      },
    },
  })
  const screen = () => stdout.lastFrame()
  const waitFor = (text: string | RegExp) =>
    until(
      () =>
        typeof text === 'string'
          ? screen().includes(text)
          : text.test(screen()),
      () => `${text}\n${screen()}\n${log.out.join('\n')}`,
      20_000,
      () => timing.advance(150),
    )
  const exited = async () => {
    let code: number | undefined
    void exit.then((c) => (code = c))
    await until(
      () => code !== undefined,
      () => `exit\n${screen()}`,
      20_000,
      () => timing.advance(150),
    )
    return code
  }
  return { stdin, stdout, screen, waitFor, exited, log }
}

describe('by hand', () => {
  test('upgrade, fix, undo, choose, check: no agent', async () => {
    const run = start(['finish'])
    await run.waitFor('How do you want to finish?')
    // Without Claude Code it opens on this card
    await run.waitFor(/› +Finish by hand/)
    run.stdin.press(KEYS.enter)

    // The one spot that needs an edit
    await run.waitFor('src/upload.tsx:')
    await run.waitFor('Upgrade')
    expect(run.log.ran[0].slice(0, 2)).toEqual(['npm', 'install'])
    expect(app.read('src/closable.tsx')).not.toContain('TODO')
    run.stdin.press('e')
    await run.waitFor('Opened upload.tsx')
    expect(run.log.launched[0]).toEqual([
      'code',
      '-g',
      expect.stringMatching(/src\/upload\.tsx:\d+$/) as unknown as string,
    ])
    // Fixed in the editor, TODO and all: the card goes by itself
    writeFileSync(
      path.join(app.dir, 'src/upload.tsx'),
      'export const Upload = () => <div>Drop files</div>\n',
    )
    await run.waitFor('Filled gradient tags')
    expect(run.screen()).toContain('HOW SHOULD IT LOOK?')
    expect(run.screen()).toContain('recommended')

    run.stdin.press(KEYS.enter)
    // What only an eye can check, then the codemod's own checks
    await run.waitFor('LOOK AT THESE BY EYE')
    expect(app.read('src/tags.tsx')).toContain('<Tag gradient="charon-light">')
    run.stdin.press(KEYS.enter)
    await run.waitFor(/On Cerberus v2/)
    run.stdin.press('q')
    expect(await run.exited()).toBe(0)
    expect(run.log.launched.some((argv) => argv[0] === 'claude')).toBe(false)
  }, 60_000)

  test('stopping keeps the place', async () => {
    const first = start(['finish'])
    await first.waitFor(/› +Finish by hand/)
    first.stdin.press(KEYS.enter)
    await first.waitFor('src/upload.tsx:')
    first.stdin.press(KEYS.ctrlC)
    expect(await first.exited()).toBe(0)
    expect(first.log.out.join('\n')).toContain('Come back with: npx')
    // No question this time
    const second = start(['finish'])
    await second.waitFor('src/upload.tsx:')
    second.stdin.press('s')
    await second.waitFor('Filled gradient tags')
    second.stdin.press('u')
    await second.waitFor('Undone')
    expect(second.screen()).toContain('src/upload.tsx:')
    second.stdin.press('q')
    expect(await second.exited()).toBe(0)
  }, 60_000)

  test('a failed install says so, and enter tries again', async () => {
    let tries = 0
    const run = start(['finish'], {
      run: (argv) => (argv[1] === 'install' && ++tries === 1 ? 1 : 0),
    })
    await run.waitFor(/› +Finish by hand/)
    run.stdin.press(KEYS.enter)
    await run.waitFor('THE UPGRADE FAILED')
    run.stdin.press(KEYS.enter)
    await run.waitFor('src/upload.tsx:')
    run.stdin.press('q')
    expect(await run.exited()).toBe(0)
  }, 60_000)

  test('a terminal editor gets the screen, then the card comes back', async () => {
    const run = start(['finish'], { env: { EDITOR: 'vim' } })
    await run.waitFor(/› +Finish by hand/)
    run.stdin.press(KEYS.enter)
    await run.waitFor('src/upload.tsx:')
    const frames = run.stdout.frames.length
    run.stdin.press('e')
    await until(() => run.log.launched.length === 1, 'the editor')
    expect(run.log.launched[0][0]).toBe('vim')
    await until(() => run.stdout.frames.length > frames + 2, 'new frames')
    await run.waitFor('src/upload.tsx:')
    run.stdin.press('q')
    expect(await run.exited()).toBe(0)
  }, 60_000)
})

describe('a part outside its root', () => {
  const PAGE = `import { Field, Input } from '@cerberus-design/react'

export default function Page() {
  return (
    <main>
      <Field label="Email">
        <Input />
      </Field>
      <Field.HelperText>We never share it.</Field.HelperText>
    </main>
  )
}
`
  beforeEach(() => {
    app.write('app/page.tsx', PAGE)
    app.write(
      'package.json',
      JSON.stringify({
        dependencies: { '@cerberus-design/react': '^1.9.0' },
        scripts: { build: 'next build' },
      }),
    )
  })

  const toCard = async (run: ReturnType<typeof start>) => {
    await run.waitFor(/› +Finish by hand/)
    run.stdin.press(KEYS.enter)
    await run.waitFor('src/upload.tsx:')
    run.stdin.press('x')
    await run.waitFor('Filled gradient tags')
    run.stdin.press(KEYS.enter)
    await run.waitFor('has no <Field> around it')
  }

  test('its card wraps it, undoes that, and takes an edit', async () => {
    const run = start(['finish'])
    await toCard(run)
    await run.waitFor('WILL CRASH')
    expect(run.screen()).toContain('app/page.tsx:9')
    expect(run.screen()).toContain('It renders from app/page.tsx:')
    run.stdin.press(KEYS.enter)
    await run.waitFor('LOOK AT THESE BY EYE')
    expect(app.read('app/page.tsx')).toContain(`      <Field.Root>
        <Field.HelperText>We never share it.</Field.HelperText>
      </Field.Root>
`)
    run.stdin.press(KEYS.enter)
    await run.waitFor('No part is missing its root')
    await run.waitFor('Not checked: your app’s build   npm run build')
    run.stdin.press('q')
    expect(await run.exited()).toBe(0)
  }, 60_000)

  test('skipped, it stays open and the end says it will crash', async () => {
    const run = start(['finish'])
    await toCard(run)
    run.stdin.press('s')
    await run.waitFor('LOOK AT THESE BY EYE')
    run.stdin.press(KEYS.enter)
    await run.waitFor('1 part will crash')
    await run.waitFor('WILL CRASH (1)')
    expect(run.screen()).toMatch(/with \d+ open/)
    // Back to what's open: the card, not the end
    run.stdin.press(KEYS.enter)
    await run.waitFor('has no <Field> around it')
    // Moved into its root in the editor: the card goes by itself
    app.write(
      'app/page.tsx',
      PAGE.replace(
        '        <Input />\n      </Field>\n',
        '        <Input />\n',
      ).replace(
        '</Field.HelperText>\n',
        '</Field.HelperText>\n      </Field>\n',
      ),
    )
    await run.waitFor('LOOK AT THESE BY EYE')
    run.stdin.press('q')
    expect(await run.exited()).toBe(0)
  }, 60_000)

  test('left by an agent, it’s still open at the end', async () => {
    const run = start(['finish'], {
      agent: 'claude',
      launch: () =>
        app.write('src/upload.tsx', 'export const Upload = () => <div />\n'),
    })
    await run.waitFor(/› +Finish with Claude Code/)
    run.stdin.press(KEYS.enter)
    await run.waitFor('Filled gradient tags')
    run.stdin.press(KEYS.enter)
    await run.waitFor('1 part will crash')
    run.stdin.press('q')
    expect(await run.exited()).toBe(0)
  }, 60_000)
})

describe('with Claude Code', () => {
  test('the agent fixes, the person chooses, the codemod checks', async () => {
    const run = start(['finish'], {
      agent: 'claude',
      launch: () => {
        // What the agent does: its TODO, and nothing about the choice
        app.write(
          'src/upload.tsx',
          'export const Upload = () => <div>Drop files</div>\n',
        )
      },
    })
    await run.waitFor(/› +Finish with Claude Code/)
    run.stdin.press(KEYS.enter)
    // Opens by itself once the agent is closed
    await run.waitFor('Filled gradient tags')
    expect(run.log.launched).toHaveLength(1)
    expect(run.log.launched[0][0]).toBe('claude')
    expect(run.log.launched[0][1]).toContain('check`')
    // The second option: the gradient as a border
    run.stdin.press(KEYS.down)
    await run.waitFor(/› +Outlined gradient/)
    run.stdin.press(KEYS.enter)
    await run.waitFor(/On Cerberus v2|with \d+ open/)
    expect(app.read('src/tags.tsx')).toContain('usage="outlined"')
    expect(app.read('src/tags.tsx')).not.toContain('TODO')
    run.stdin.press('q')
    expect(await run.exited()).toBe(0)
  }, 60_000)

  test('p opens the choice in the browser, and a button says so', async () => {
    const run = start(['choices'], { agent: 'claude' })
    await run.waitFor('Filled gradient tags')
    expect(run.screen()).toContain(' p  Open in your browser')
    run.stdin.press('p')
    await run.waitFor('Opened in your browser')
    expect(run.log.opened[0]).toEndWith('index.html')
    run.stdin.press('q')
    expect(await run.exited()).toBe(0)
  }, 60_000)
})

test('no screen is wider than an 80-column terminal', async () => {
  const run = start(['finish'], { cols: 80, rows: 24 })
  await run.waitFor(/› +Finish by hand/)
  run.stdin.press(KEYS.enter)
  await run.waitFor('src/upload.tsx:')
  run.stdin.press('s')
  await run.waitFor('Filled gradient tags')
  run.stdin.press(KEYS.enter)
  await run.waitFor('LOOK AT THESE BY EYE')
  run.stdin.press(KEYS.enter)
  await run.waitFor(/with \d+ open/)
  run.stdin.press('q')
  expect(await run.exited()).toBe(0)
  for (const frame of run.stdout.frames) {
    // oxlint-disable-next-line no-control-regex
    const lines = frame.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').split('\n')
    expect(
      Math.max(...lines.map((line) => [...line].length)),
    ).toBeLessThanOrEqual(80)
  }
}, 60_000)
