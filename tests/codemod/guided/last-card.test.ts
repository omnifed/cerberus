/**
 * The end of each stage of `finish` by hand (#2979): the last card leaves an
 * empty list, and what comes next can take a while. Every frame in between is
 * drawn here, with keys pressed while the codemod works.
 */
import { Session, check } from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { mkdirSync, rmSync, symlinkSync } from 'node:fs'
import path from 'node:path'
import { KEYS, until } from '../utils/terminal'
import { migrated, startIn, type App } from './utils'

const TSC = path.join(
  import.meta.dir,
  '../../../node_modules/typescript/bin/tsc',
)
const SEARCHING = 'Looking for parts that will crash'
const OK = 'export const a: number = 1\n'

let app: App
let undoSpies: Array<() => void> = []

/** An app whose TODOs and choice are settled, with these type errors. */
beforeEach(async () => {
  app = await migrated()
  app.write('src/upload.tsx', 'export const Upload = () => null\n')
  app.write(
    'src/tags.tsx',
    app
      .read('src/tags.tsx')
      .replace(/.*TODO.*\n/, '')
      .replace(' usage="filled"', ''),
  )
  // Its shape would be one of the spots to look at
  rmSync(path.join(app.dir, 'src/closable.tsx'))
  app.write(
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        strict: true,
        types: [],
        paths: { 'styled-system/*': ['./styled-system/*'] },
      },
      include: ['src/*.ts'],
    }),
  )
  app.write('src/ok.ts', 'export {}\n')
  mkdirSync(path.join(app.dir, 'node_modules/.bin'), { recursive: true })
  symlinkSync(TSC, path.join(app.dir, 'node_modules/.bin/tsc'))
})
afterEach(() => {
  for (const restore of undoSpies) restore()
  undoSpies = []
  app.remove()
})

const errors = (...names: string[]) => {
  for (const name of names) {
    app.write(`src/${name}.ts`, `export const ${name}: number = '${name}'\n`)
  }
}

const start = () => startIn(app, ['finish'])
type Run = ReturnType<typeof start>

const byHand = async (run: Run) => {
  await run.waitFor(/› +Finish by hand/)
  run.stdin.press(KEYS.enter)
}

const REAL = {
  findRoots: Session.prototype.findRoots,
  typeErrors: Session.prototype.typeErrors,
}

/** Holds a method of the session until it's let go. */
function hold(method: 'findRoots' | 'typeErrors') {
  const real = REAL[method] as () => Promise<never>
  let open = () => {}
  const gate = new Promise<void>((resolve) => (open = resolve))
  let calls = 0
  const spy = spyOn(Session.prototype, method).mockImplementation(
    async function (this: Session) {
      calls++
      await gate
      return real.call(this)
    },
  )
  undoSpies.push(() => spy.mockRestore())
  return { open, calls: () => calls }
}

/** Several frames, so that a screen with nothing to draw would throw. */
const drawMore = async (run: Run) => {
  const { length } = run.stdout.frames
  await until(() => run.stdout.frames.length > length + 3, 'more frames')
}

const quit = async (run: Run) => {
  run.stdin.press('q')
  expect(await run.exited()).toBe(0)
  expect(run.log.out.join('\n')).not.toContain('TypeError')
}

/** `with 3 open`, on the last screen and from `check`. */
const openOnScreen = (run: Run) =>
  Number(/with (\d+) open/.exec(run.screen())?.[1] ?? 0)
const checked = () => check(new Session(app.dir))

describe('the last type error', () => {
  test('skipped: the search for crashes has a screen, then the end', async () => {
    errors('a')
    const run = start()
    await byHand(run)
    await run.waitFor('src/a.ts:1')
    const search = hold('findRoots')
    run.stdin.press('s')
    await run.waitFor(SEARCHING)
    // Keys of the card that's gone do nothing here
    run.stdin.press('s', 'c', 'e', 'u', 'x', 'q', KEYS.enter, KEYS.right)
    await drawMore(run)
    expect(run.screen()).toContain(SEARCHING)
    expect(run.log.launched).toEqual([])
    search.open()
    await run.waitFor('1 new type error')
    expect(openOnScreen(run)).toBe(1)
    await quit(run)
  }, 60_000)

  test('fixed, and checked again with c', async () => {
    errors('a')
    const run = start()
    await byHand(run)
    await run.waitFor('src/a.ts:1')
    // No time passes for the file's watcher before `c`
    app.write('src/a.ts', OK)
    const search = hold('findRoots')
    run.stdin.press('c')
    await run.waitFor(SEARCHING)
    await drawMore(run)
    search.open()
    // Nothing is open: the scene that ends a clean migration
    await run.waitFor('0 new type errors')
    run.stdin.press(KEYS.enter)
    expect(await run.exited()).toBe(0)
  }, 60_000)

  test('fixed in the editor: the save alone moves on', async () => {
    errors('a')
    const run = start()
    await byHand(run)
    await run.waitFor('src/a.ts:1')
    run.stdin.press('e')
    await run.waitFor('Opened a.ts:1')
    const search = hold('findRoots')
    app.write('src/a.ts', OK)
    await run.waitFor(SEARCHING)
    await drawMore(run)
    search.open()
    await run.waitFor('0 new type errors')
    run.stdin.press(KEYS.enter)
    expect(await run.exited()).toBe(0)
  }, 60_000)

  test('one of many: the others stay, and the rest go one by one', async () => {
    errors('a', 'b', 'c')
    const run = start()
    await byHand(run)
    await run.waitFor('1 of 3')
    // The last card of the list, not the last one left
    run.stdin.press(KEYS.left)
    await run.waitFor('src/c.ts:1')
    run.stdin.press('s')
    await run.waitFor('src/b.ts:1')
    app.write('src/b.ts', OK)
    run.stdin.press('c')
    await run.waitFor('1 error gone')
    await run.waitFor('src/a.ts:1')
    run.stdin.press('s')
    await run.waitFor('2 new type errors')
    expect(openOnScreen(run)).toBe(2)
    await quit(run)
  }, 60_000)

  test('a search that ends at once still says what it is', async () => {
    errors('a')
    const run = start()
    await byHand(run)
    await run.waitFor('src/a.ts:1')
    const quick = spyOn(Session.prototype, 'findRoots').mockResolvedValue([])
    undoSpies.push(() => quick.mockRestore())
    run.stdin.press('s')
    await run.waitFor(SEARCHING)
    // The search is over, and the clock stands still
    await drawMore(run)
    expect(run.screen()).toContain(SEARCHING)
    await run.waitFor('with 1 open')
    await quit(run)
  }, 60_000)

  test('ctrl+c stops the search, and finish comes back after it', async () => {
    errors('a')
    const run = start()
    await byHand(run)
    await run.waitFor('src/a.ts:1')
    const search = hold('findRoots')
    run.stdin.press('s')
    await run.waitFor(SEARCHING)
    run.stdin.press(KEYS.ctrlC)
    await run.waitFor('stopping after this step')
    search.open()
    expect(await run.exited()).toBe(0)
    expect(run.log.out.join('\n')).toContain('Come back with: npx')
  }, 60_000)

  test('a check that can’t run keeps the card and says why', async () => {
    errors('a')
    const run = start()
    await byHand(run)
    await run.waitFor('src/a.ts:1')
    rmSync(path.join(app.dir, 'node_modules/.bin/tsc'))
    run.stdin.press('c')
    await run.waitFor('Types couldn’t be checked')
    expect(run.screen()).toContain('src/a.ts:1')
    await quit(run)
  }, 60_000)

  test('a save during the check is checked too', async () => {
    errors('a')
    const run = start()
    await byHand(run)
    await run.waitFor('src/a.ts:1')
    const types = hold('typeErrors')
    run.stdin.press('c')
    await run.waitFor('checking your edit')
    run.stdin.press('c')
    await drawMore(run)
    expect(types.calls()).toBe(1)
    types.open()
    await run.waitFor('Still there')
    expect(types.calls()).toBe(2)
    await quit(run)
  }, 60_000)
})

describe('the last card of the other stages', () => {
  test('a TODO, then the final checks: a screen for each wait', async () => {
    app.write('src/upload.tsx', TODO_FILE)
    const run = start()
    await byHand(run)
    await run.waitFor('src/upload.tsx:')
    const types = hold('typeErrors')
    run.stdin.press('s')
    await run.waitFor('Type-checking against v2')
    run.stdin.press('s', 'x', 'u', KEYS.enter)
    await drawMore(run)
    expect(run.screen()).toContain('Type-checking against v2')
    const last = hold('typeErrors')
    types.open()
    await run.waitFor('Checking the whole migration')
    run.stdin.press('s', 'x', 'u', KEYS.enter)
    await drawMore(run)
    last.open()
    await run.waitFor('Skipped (1)'.toUpperCase())
    expect(openOnScreen(run)).toBe(1)
    await quit(run)
  }, 60_000)

  test('a choice: undo from the end opens it again', async () => {
    app.write('src/tags.tsx', CHOICE_FILE)
    const run = start()
    await byHand(run)
    await run.waitFor('Filled gradient tags')
    const types = hold('typeErrors')
    // Past every option: skip
    run.stdin.press(KEYS.up)
    await run.waitFor(/› +Skip for now/)
    run.stdin.press(KEYS.enter)
    await run.waitFor('Type-checking against v2')
    await drawMore(run)
    types.open()
    await run.waitFor('with 1 open')
    run.stdin.press('u')
    await run.waitFor('Undone: Skipped')
    expect(run.screen()).toContain('Filled gradient tags')
    await quit(run)
  }, 60_000)

  test('a TODO skipped before the agent had it: undo checks again', async () => {
    app.write('src/upload.tsx', TODO_FILE)
    const run = startIn(app, ['finish'], { agent: 'claude' })
    await run.waitFor(/› +Finish with Claude Code/)
    run.stdin.press(KEYS.right)
    await byHand(run)
    await run.waitFor('src/upload.tsx:')
    run.stdin.press('s')
    await run.waitFor('hand it to Claude')
    run.stdin.press('a')
    await run.waitFor('Add the migration skill')
    await run.waitFor('hand it to Claude')
    expect(run.log.launched).toHaveLength(1)
    run.stdin.press('u')
    await run.waitFor('Checking the whole migration')
    await run.waitFor('with 1 open')
    await quit(run)
  }, 60_000)
})

describe('undo', () => {
  test('right after the last card brings that type error back', async () => {
    errors('a')
    // Something to look at, so there's a screen between Types and the end
    app.write('docs/page.mdx', "import { Tag } from '@cerberus-design/react'\n")
    app.write(
      'cerberus-v2-report.json',
      JSON.stringify({
        ...JSON.parse(app.read('cerberus-v2-report.json')),
        unscanned: ['docs/page.mdx'],
      }),
    )
    const run = start()
    await byHand(run)
    await run.waitFor('src/a.ts:1')
    run.stdin.press('s')
    await run.waitFor('LOOK AT THESE BY EYE')
    run.stdin.press('u')
    await run.waitFor('Undone: Skipped')
    expect(run.screen()).toContain('src/a.ts:1')
    run.stdin.press('s')
    await run.waitFor('LOOK AT THESE BY EYE')
    // The last thing to look at, taken off and put back
    run.stdin.press('x')
    await run.waitFor('with 1 open')
    run.stdin.press('u')
    await run.waitFor('LOOK AT THESE BY EYE')
    run.stdin.press(KEYS.enter)
    await run.waitFor('with 1 open')
    await quit(run)
  }, 60_000)

  test('from the last screen goes to the stage of the step', async () => {
    errors('a', 'b')
    const run = start()
    await byHand(run)
    await run.waitFor('src/a.ts:1')
    run.stdin.press('s')
    await run.waitFor('src/b.ts:1')
    run.stdin.press('u')
    await run.waitFor('Undone: Skipped')
    expect(run.screen()).toContain('1 of 2')
    run.stdin.press('s')
    await run.waitFor('src/b.ts:1')
    run.stdin.press('s')
    await run.waitFor('with 2 open')
    run.stdin.press('u')
    await run.waitFor('src/b.ts:1')
    expect(run.screen()).toContain('1 of 1')
    // Fixed outside: the error the step was about is gone, so go on
    app.write('src/b.ts', OK)
    await run.waitFor('with 1 open')
    await quit(run)
  }, 60_000)
})

describe('the last part that will crash', () => {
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
  const CARD = 'has no <Field> around it'
  beforeEach(() => app.write('app/page.tsx', PAGE))

  test('undo from the end searches again and brings the card back', async () => {
    const run = start()
    await byHand(run)
    await run.waitFor(CARD)
    run.stdin.press('s')
    await run.waitFor('1 part will crash')
    const search = hold('findRoots')
    run.stdin.press('u')
    await run.waitFor(SEARCHING)
    await drawMore(run)
    search.open()
    await run.waitFor(CARD)
    run.stdin.press(KEYS.enter)
    await run.waitFor('0 new type errors')
    run.stdin.press('u')
    await run.waitFor(CARD)
    expect(app.read('app/page.tsx')).toBe(PAGE)
    await quit(run)
  }, 60_000)

  test('its file deleted while the card is up: the card goes', async () => {
    const run = start()
    await byHand(run)
    await run.waitFor(CARD)
    rmSync(path.join(app.dir, 'app/page.tsx'))
    await run.waitFor('0 new type errors')
    run.stdin.press(KEYS.enter)
    expect(await run.exited()).toBe(0)
  }, 60_000)
})

describe('stopping and coming back', () => {
  test('finish, check and the resumed session count the same', async () => {
    errors('a', 'b')
    app.write('app/page.tsx', PAGE_WITH_CRASH)
    app.write('src/upload.tsx', TODO_FILE)
    const first = start()
    await byHand(first)
    await first.waitFor('src/upload.tsx:')
    first.stdin.press('s')
    await first.waitFor('src/a.ts:1')
    first.stdin.press('s')
    await first.waitFor('src/b.ts:1')
    first.stdin.press('s')
    await first.waitFor('has no <Field> around it')
    first.stdin.press('s')
    await first.waitFor('with 4 open')
    await quit(first)

    expect((await checked()).open).toBe(4)
    // What was skipped isn't asked again, and is still counted
    const second = start()
    await second.waitFor('with 4 open')
    const seen = second.stdout.frames.join('')
    expect(seen).not.toContain('has no <Field> around it')
    // Enter takes all of it up again
    second.stdin.press(KEYS.enter)
    await second.waitFor('src/upload.tsx:')
    second.stdin.press('s')
    await second.waitFor('src/a.ts:1')
    await quit(second)
  }, 90_000)
})

const PAGE_WITH_CRASH = `import { Field } from '@cerberus-design/react'

export default function Page() {
  return <Field.HelperText>We never share it.</Field.HelperText>
}
`
const CHOICE_FILE = `import { Tag } from '@cerberus-design/react'

export const New = () => (
  // TODO(cerberus-v2): Gradient tags are filled unless they say usage="outlined" in v2: drop usage="filled" to keep the fill. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-gradient-usage]
  <Tag gradient="charon-light" usage="filled">
    New
  </Tag>
)
`
const TODO_FILE = `// TODO(cerberus-v2): FileUploadContent was removed. Use a div with className={fileUploader().label}. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [file-upload-content-removed]
import { FileUploadContent } from '@cerberus-design/react'

export const Upload = () => <FileUploadContent>Drop files</FileUploadContent>
`
