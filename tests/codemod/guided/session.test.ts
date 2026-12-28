/** The guided engine: automatic fixes, choices, skipping, undo, the end. */
import {
  STATE_FILE,
  Session,
  check,
  countOpen,
  main,
  newErrors,
  parseTsc,
  type Choice,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { V1_FILES, migrated, tempApp, type App } from './utils'

let app: App
beforeEach(async () => {
  app = await migrated()
})
afterEach(() => app.remove())

const CUSTOM = {
  id: 'upload-look',
  title: 'The upload box',
  why: 'v1 had a component for it. v2 has a recipe.',
  sites: [{ file: 'src/upload.tsx', line: 4 }],
  preview: { before: '<FileUploadContent>' },
  options: [
    {
      id: 'plain',
      label: 'Plain',
      detail: 'No box.',
      apply: 'codemod',
      edits: [
        { file: 'src/upload.tsx', find: 'Drop files', replace: 'Drop $& here' },
      ],
      after: '<div>',
    },
    {
      id: 'box',
      label: 'Box',
      detail: 'As v1.',
      recommended: true,
      apply: 'agent',
      note: 'Use the fileUploader recipe.',
      after: '<div className>',
    },
  ],
}

async function cli(...argv: string[]) {
  const out: string[] = []
  const err: string[] = []
  const code = await main(argv, {
    cwd: app.dir,
    env: {},
    isTTY: false,
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
  })
  return { code, stdout: out.join('\n'), stderr: err.join('\n') }
}

describe('what is left', () => {
  test('the outlook says who settles each spot, and does not edit', () => {
    const before = app.read('src/closable.tsx')
    expect(new Session(app.dir).outlook()).toEqual({
      automatic: 1,
      guided: 1,
      choices: 1,
      choicePlaces: 1,
      crashes: 0,
    })
    expect(app.read('src/closable.tsx')).toBe(before)
  })

  test('certain fixes are applied with their TODO; the rest stay', async () => {
    const session = new Session(app.dir)
    expect(await session.applyCertain()).toBe(1)
    expect(app.read('src/closable.tsx')).not.toContain('TODO')
    expect(app.read('src/closable.tsx')).toContain('Close me')
    expect(app.read('src/closable.tsx')).not.toContain('shape=')
    expect(session.sites().map((site) => site.file)).toEqual(['src/upload.tsx'])
    // Again: nothing more
    expect(await session.applyCertain()).toBe(0)
  })
})

describe('choices', () => {
  test('a rule choice edits the code, and undo takes it back', () => {
    const session = new Session(app.dir)
    const before = app.read('src/tags.tsx')
    const [choice] = session.openChoices()
    expect(choice.id).toBe('tag-gradient-usage')
    expect(choice.sites[0].values).toEqual({
      text: 'New',
      gradient: 'charon-light',
    })
    const [filled, outlined] = choice.options
    expect(filled.recommended).toBe(true)
    expect(session.answer(choice, outlined)).toEqual({ places: 1, left: 0 })
    expect(app.read('src/tags.tsx')).toContain('usage="outlined"')
    expect(app.read('src/tags.tsx')).not.toContain('TODO')
    expect(session.openChoices()).toEqual([])
    expect(session.undo()).toEqual({
      undone: outlined.label,
      stage: 'choose',
    })
    expect(app.read('src/tags.tsx')).toBe(before)
    expect(session.openChoices()).toHaveLength(1)
    expect(session.undo()).toBeNull()
  })

  test('undo keeps an edit made since', () => {
    const session = new Session(app.dir)
    const [choice] = session.openChoices()
    session.answer(choice, choice.options[0])
    app.write('src/tags.tsx', '// mine\n')
    expect(session.undo()).toEqual({ blocked: 'src/tags.tsx' })
    expect(app.read('src/tags.tsx')).toBe('// mine\n')
  })

  test('an agent adds one, the codemod applies it exactly', async () => {
    app.write('new.json', JSON.stringify(CUSTOM))
    const added = await cli('choices', 'add', 'new.json')
    expect(added.stdout).toContain('Added 1')
    const listed = await cli('choices')
    expect(listed.stdout).toContain('upload-look: The upload box')
    // The recommended one first
    expect(listed.stdout.indexOf('- box (recommended)')).toBeLessThan(
      listed.stdout.indexOf('- plain'),
    )
    const answered = await cli('choices', 'answer', 'upload-look', 'plain')
    expect(answered.code).toBe(0)
    // `$&` in code is code, not a pattern
    expect(app.read('src/upload.tsx')).toContain('Drop $& here')
  })

  test('an answer for the agent waits for it', () => {
    app.write(
      'cerberus-v2-choices.json',
      JSON.stringify({
        choicesVersion: 1,
        choices: [{ ...CUSTOM, answer: null, status: 'open' }],
      }),
    )
    const session = new Session(app.dir)
    const choice = session
      .openChoices()
      .find((c) => c.id === 'upload-look') as Choice
    const box = choice.options.find((o) => o.id === 'box')!
    expect(session.answer(choice, box)).toEqual({ places: 0, left: 1 })
    expect(session.forAgent().map((c) => c.id)).toEqual(['upload-look'])
    session.agentApplied()
    expect(session.forAgent()).toEqual([])
  })

  test('a bad one is refused, with what to fix', async () => {
    app.write(
      'bad.json',
      JSON.stringify({
        ...CUSTOM,
        id: 'Bad Id',
        sites: [{ file: '../outside.tsx', line: 1 }],
        options: [
          {
            ...CUSTOM.options[0],
            edits: [{ file: 'src/upload.tsx', find: 'zzz', replace: '' }],
          },
          { ...CUSTOM.options[1], recommended: false, note: '' },
        ],
      }),
    )
    const { code, stderr } = await cli('choices', 'add', 'bad.json')
    expect(code).toBe(1)
    for (const problem of [
      'id must be kebab-case',
      'outside the app',
      'matches 0 places',
      'needs a note',
      'exactly one option must be recommended',
    ]) {
      expect(stderr).toContain(problem)
    }
    expect(existsSync(path.join(app.dir, 'cerberus-v2-choices.json'))).toBe(
      false,
    )
  })
})

describe('the end', () => {
  test('skipped spots are open, never clean', async () => {
    const session = new Session(app.dir)
    await session.applyCertain()
    session.skip(session.sites()[0])
    session.skipChoice(session.openChoices()[0])
    expect(session.sites()).toEqual([])
    expect(session.openChoices()).toEqual([])
    // Another process picks the skips up
    const result = await new Session(app.dir).verify()
    expect(result.open).toHaveLength(2)
    expect(result.todos).toBeGreaterThan(0)
    expect(result.clean).toBe(false)
    session.unskip()
    expect(session.sites()).toHaveLength(1)
    expect(session.openChoices()).toHaveLength(1)
  })

  test('types that could not be checked are not clean either', async () => {
    const session = new Session(app.dir)
    await session.applyCertain()
    const [choice] = session.openChoices()
    session.answer(choice, choice.options[0])
    expect(session.resolve(session.sites()[0])).toBe(true)
    const result = await session.verify()
    expect(result.types).toBeNull()
    expect(result.open).toEqual([])
    expect(result.clean).toBe(false)
  })

  test('cleanUp removes only its own files', () => {
    const session = new Session(app.dir)
    session.save()
    expect(existsSync(path.join(app.dir, STATE_FILE))).toBe(true)
    session.cleanUp()
    expect(existsSync(path.join(app.dir, STATE_FILE))).toBe(false)
    expect(existsSync(path.join(app.dir, 'cerberus-v2-report.json'))).toBe(true)
  })
})

describe('type errors', () => {
  const error = (file: string, line: number, message = 'm') => ({
    file,
    line,
    code: 'TS2322',
    message,
  })
  test('one v1 had is not new, even on another line; a second one is', () => {
    const baseline = [error('a.ts', 1)]
    expect(newErrors([error('a.ts', 9)], baseline)).toEqual([])
    expect(newErrors([error('a.ts', 9), error('a.ts', 12)], baseline)).toEqual([
      error('a.ts', 12),
    ])
    expect(newErrors([error('a.ts', 1)], null)).toHaveLength(1)
  })

  test('reads tsc output', () => {
    expect(
      parseTsc("src/a.tsx(3,5): error TS2322: Type 'x'.\n  detail\n", '/app'),
    ).toEqual([
      {
        file: 'src/a.tsx',
        line: 3,
        code: 'TS2322',
        message: "Type 'x'.",
        detail: 'detail',
      },
    ])
  })
})

describe('check, the text an agent starts from', () => {
  test('lists its TODOs, the new errors with a hint, and the choices to leave', async () => {
    const { text, left } = await check(new Session(app.dir), {
      types: [
        {
          file: 'src/upload.tsx',
          line: 1,
          code: 'TS2339',
          message: "Property 'shape' does not exist on type 'TagProps'.",
        },
      ],
    })
    expect(text).toContain('TODOs (2)')
    expect(text).toContain('[file-upload-content-removed, guide §5]')
    expect(text).toContain('Type errors (1')
    expect(text).toContain('Hint: TagProps is a union of three tags')
    expect(text).toContain('Filled gradient tags (1 place)')
    expect(left).toBe(3)
  })

  test('lists what was skipped as open, and counts what the last screen does', async () => {
    const session = new Session(app.dir)
    await session.applyCertain()
    session.skip(session.sites()[0])
    // Lines above it since: it's listed where it is now
    app.write('src/upload.tsx', `\n\n${app.read('src/upload.tsx')}`)
    const skipped = await check(new Session(app.dir), { types: [] })
    expect(skipped.text).toContain('TODOs (1, 1 skipped in finish)')
    expect(skipped.text).toContain(
      'src/upload.tsx:4 [file-upload-content-removed, guide §5, skipped]',
    )
    expect(skipped.text).not.toContain('none left')
    expect(skipped.text).not.toContain('Not checked')
    expect(skipped.left).toBe(1)

    session.skipChoice(session.openChoices()[0])
    const both = await check(new Session(app.dir), { types: [] })
    expect(both.text).toContain('Choices the person skipped (1)')
    expect(both.text).toContain('Open in all: 2 (2 TODOs)')
    const result = await new Session(app.dir).verify()
    expect(both.open).toBe(countOpen(result))
    expect(result.open.map(({ file, line }) => `${file}:${line}`)).toEqual([
      'src/upload.tsx:4',
      'src/tags.tsx:5',
    ])
  })

  test('a choice an agent added and the person skipped is open too', async () => {
    app.write('new.json', JSON.stringify(CUSTOM))
    await cli('choices', 'add', 'new.json')
    await cli('choices', 'answer', 'upload-look', 'skip')
    const { text } = await check(new Session(app.dir), { types: [] })
    expect(text).toContain(
      'Choices the person skipped (1): still open, leave their TODOs\n- The upload box (1 place)',
    )
    const result = await new Session(app.dir).verify()
    expect(result.open.map((item) => item.text)).toEqual(['The upload box'])
    const again = new Session(app.dir)
    again.unskip()
    expect(again.openChoices().map((choice) => choice.id)).toContain(
      'upload-look',
    )
  })

  test('says none are left only when no TODO is in the code', async () => {
    const session = new Session(app.dir)
    await session.applyCertain()
    session.resolve(session.sites()[0])
    const choice = await check(session, { types: [] })
    expect(choice.text).toContain(
      'TODOs: none left but the 1 of the choices below',
    )
    expect(choice.left).toBe(0)
    expect(choice.open).toBe(1)
    const [tags] = session.openChoices()
    session.answer(tags, tags.options[0])
    const done = await check(session, { types: [] })
    expect(done.text).toStartWith('TODOs: none left\n')
    expect(done.text).not.toContain('Open in all')
    expect(done.open).toBe(0)
  })
})

describe('finish before the codemod has run', () => {
  const v1 = () => {
    const fresh = tempApp()
    fresh.write(
      'package.json',
      JSON.stringify({ dependencies: { '@cerberus-design/react': '^1.9.0' } }),
    )
    for (const [file, content] of Object.entries(V1_FILES)) {
      fresh.write(file, content)
    }
    return fresh
  }
  const run = async (dir: string, ...argv: string[]) => {
    const err: string[] = []
    const code = await main(argv, {
      cwd: dir,
      env: {},
      isTTY: false,
      stdout: () => {},
      stderr: (text) => err.push(text),
    })
    return { code, err: err.join('\n') }
  }

  test('stops, and leaves the packages alone, a dry run included', async () => {
    const fresh = v1()
    try {
      const before = fresh.read('package.json')
      expect((await run(fresh.dir, 'finish')).err).toContain(' v2')
      await run(
        fresh.dir,
        'v2',
        '--dry-run',
        '--report',
        'cerberus-v2-report.json',
      )
      expect(new Session(fresh.dir).started).toBe(false)
      const { code, err } = await run(fresh.dir, 'finish')
      expect(code).toBe(1)
      expect(err).toContain('hasn’t changed this app yet')
      expect(fresh.read('package.json')).toBe(before)
    } finally {
      fresh.remove()
    }
  })

  test('goes on after a run without a report: its TODOs say it ran', async () => {
    const fresh = v1()
    try {
      await run(fresh.dir, 'v2', '--force')
      expect(new Session(fresh.dir).started).toBe(true)
    } finally {
      fresh.remove()
    }
  })

  test('the last check tells how far it is', async () => {
    const parts: number[] = []
    await new Session(app.dir).rerun((part) => parts.push(part))
    expect(parts.at(-1)).toBe(1)
    expect(parts).toEqual([...parts].sort((a, b) => a - b))
  })
})
