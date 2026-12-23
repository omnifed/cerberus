/**
 * Guide §6, "Parts need their root": a part that v1 could render alone and v2
 * can't. It type-checks and leaves no TODO, so only this search can find it.
 */
import { Session, check, main } from '@cerberus-design/codemod'
import { Dialog, Field, Table } from '@cerberus-design/react'
import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import { tempApp, type App } from './utils'

let app: App
beforeEach(() => {
  app = tempApp()
  app.write(
    'package.json',
    JSON.stringify({ dependencies: { '@cerberus-design/react': '^1.9.0' } }),
  )
})
afterEach(() => app.remove())

/** Runs the codemod on v1 files, and checks them with no type errors. */
async function migrate(files: Record<string, string>) {
  for (const [file, content] of Object.entries(files)) app.write(file, content)
  const code = await main(
    ['v2', '--force', '--report', 'cerberus-v2-report.json'],
    {
      cwd: app.dir,
      env: {},
      isTTY: false,
      stdout: () => {},
      stderr: () => {},
    },
  )
  expect(code).toBe(0)
  const session = new Session(app.dir)
  await session.applyCertain()
  await session.searchBehavior()
  // tsc finds nothing here, and the temp app has no TypeScript to say so
  session.typeErrors = async () => ({ errors: [] })
  return session
}

const HINT = `import { FieldHelperText } from '@cerberus-design/react'

export default function Page() {
  return <FieldHelperText>We never share it.</FieldHelperText>
}
`

describe('what v2 does', () => {
  test.each([
    ['Field.HelperText', () => <Field.HelperText>Hint</Field.HelperText>],
    ['Table.Cell', () => <Table.Cell>1</Table.Cell>],
    ['Dialog.Title', () => <Dialog.Title>Hi</Dialog.Title>],
  ])('%s throws on its own', (_, Lone) => {
    const quiet = spyOn(console, 'error').mockImplementation(() => {})
    try {
      expect(() => render(<Lone />)).toThrow('missing its Provider')
    } finally {
      quiet.mockRestore()
    }
  })
})

describe('a part that will crash', () => {
  test('is never clean', async () => {
    const session = await migrate({ 'app/page.tsx': HINT })
    expect(app.read('app/page.tsx')).toContain('<Field.HelperText>')
    const result = await session.verify()
    expect(result.edits + result.todos).toBe(0)
    expect(result.clean).toBe(false)
  })

  test('is in the list an agent starts from', async () => {
    const session = await migrate({ 'app/page.tsx': HINT })
    const { text, left } = await check(session, { types: [] })
    expect(text).toContain('app/page.tsx:4')
    expect(left).toBe(1)
  })

  test('is in the run’s summary and report, dry or not', async () => {
    for (const args of [['--dry-run'], []]) {
      app.write('app/page.tsx', HINT)
      let out = ''
      const code = await main(
        ['v2', '--plain', '--force', '--report', 'r.json', ...args],
        {
          cwd: app.dir,
          env: {},
          isTTY: false,
          stdout: (text) => (out += `${text}\n`),
          stderr: () => {},
        },
      )
      expect(code).toBe(0)
      expect(out).toContain('Will crash (1)')
      expect(out).toContain('app/page.tsx:4')
      const report = JSON.parse(app.read('r.json'))
      expect(report.status).toBe('flags')
      expect(report.reportVersion).toBe(1)
      expect(report.rootless).toEqual([
        {
          file: 'app/page.tsx',
          line: 4,
          part: 'Field.HelperText',
          root: 'Field',
          verdict: 'crash',
          v1: false,
          from: ['app/page.tsx:4'],
          why: '<Field.HelperText> has no <Field> around it, so it throws when it renders.',
        },
      ])
    }
  })

  test('wrapped, the app is clean, and the build is still unchecked', async () => {
    app.write(
      'package.json',
      JSON.stringify({
        dependencies: { '@cerberus-design/react': '^1.9.0' },
        scripts: { build: 'next build' },
      }),
    )
    const session = await migrate({ 'app/page.tsx': HINT })
    const [spot] = await session.findRoots()
    expect(session.applyRootFix(spot)).toBe(true)
    const result = await session.verify()
    expect(result.crashes).toEqual([])
    expect(result.clean).toBe(true)
    expect(result.build).toBe('npm run build')
    const { text, left } = await check(session, { types: [] })
    expect(left).toBe(0)
    expect(text).toContain("Not checked: your app's build (npm run build)")
  })
})

test('one it can’t tell is listed, and doesn’t block', async () => {
  const session = await migrate({
    'src/hint.tsx': HINT.replace('default function Page', 'function Hint'),
  })
  const result = await session.verify()
  expect(result.clean).toBe(true)
  expect(result.looks).toContainEqual(
    expect.objectContaining({
      file: 'src/hint.tsx',
      title: 'Parts that may need a root',
    }),
  )
  const { text, left } = await check(session, { types: [] })
  expect(left).toBe(0)
  expect(text).toContain('Look at these (1)')
  // Checked by a person: off the list for good
  session.looksRight('Parts that may need a root')
  expect((await session.verify()).looks).toEqual([])
})

test('check on an app nobody prepared writes nothing', async () => {
  app.write(
    'app/page.tsx',
    HINT.replaceAll('FieldHelperText', 'Field.HelperText').replace(
      '{ Field.HelperText }',
      '{ Field }',
    ),
  )
  const { text } = await check(new Session(app.dir), { types: [] })
  expect(text).toContain('Will crash (1)')
  expect(readdirSync(app.dir).sort()).toEqual(['app', 'package.json'])
})
