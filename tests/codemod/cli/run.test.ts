import {
  TRANSFORMS,
  runTransforms,
  type Transform,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

let dir: string
const write = (file: string, content: string) => {
  const full = path.join(dir, file)
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(full, content)
  return full
}

/** A transform that appends `!` and reports what it saw. */
const bang: Transform = {
  name: 'test/bang',
  title: 'Bang',
  description: 'Appends !',
  accepts: (file) => file.endsWith('.ts'),
  apply(source, context) {
    const deps = context.dependencies()
    context.edit(1, 'a', 'b')
    context.flag(
      1,
      'preset-options',
      `deps: ${Object.keys(deps).join(',')}`,
      'https://example.com',
    )
    context.flag(
      1,
      'preset-options',
      `deps: ${Object.keys(deps).join(',')}`,
      'https://example.com',
    )
    return `${source}!`
  },
}
const noop: Transform = { ...bang, name: 'test/noop', apply: () => undefined }
const broken: Transform = {
  ...bang,
  name: 'test/broken',
  apply: () => {
    throw new Error('bad input\nwith detail')
  },
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-run-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('runTransforms', () => {
  test('chains transforms, counts and writes once', () => {
    write(
      'package.json',
      JSON.stringify({ dependencies: { a: '1' }, devDependencies: { b: '1' } }),
    )
    write('pkg/package.json', '{ not json')
    const files = [
      write('src/x.ts', 'x'),
      write('pkg/y.ts', 'y'),
      write('src/z.css', 'z'),
    ]
    const edits: string[] = []
    const flags: string[] = []
    const result = runTransforms({
      files,
      transforms: [bang, noop, bang],
      cwd: dir,
      write: true,
      onEdit: (e) => edits.push(e.file),
      onFlag: (f) => flags.push(`${f.file}: ${f.message}`),
    })
    const todo =
      '// TODO(cerberus-v2): deps: a,b https://example.com [preset-options]'
    // The second bang finds the first one's TODO and adds no other
    expect(readFileSync(files[0], 'utf8')).toBe(`${todo}\nx!!`)
    expect(readFileSync(files[2], 'utf8')).toBe('z')
    expect(result.scanned).toBe(3)
    expect(result.changed.map((c) => [c.file, c.transforms])).toEqual([
      ['src/x.ts', ['test/bang', 'test/bang']],
      ['pkg/y.ts', ['test/bang', 'test/bang']],
    ])
    // bang runs twice per file and shares its counter
    expect(result.counts['test/bang']).toEqual({ files: 4, edits: 4, flags: 4 })
    expect(result.counts['test/noop']).toEqual({ files: 0, edits: 0, flags: 0 })
    expect(edits).toEqual(['src/x.ts', 'src/x.ts', 'pkg/y.ts', 'pkg/y.ts'])
    // Each flag once per transform run; the broken package.json reads as empty
    expect(flags).toEqual([
      'src/x.ts: deps: a,b',
      'src/x.ts: deps: a,b',
      'pkg/y.ts: deps:',
      'pkg/y.ts: deps:',
    ])
  })

  test('without write, leaves files alone', () => {
    const file = write('x.ts', 'x')
    const result = runTransforms({
      files: [file],
      transforms: [bang],
      cwd: dir,
      write: false,
    })
    expect(readFileSync(file, 'utf8')).toBe('x')
    expect(result.changed[0].after).toBe(
      '// TODO(cerberus-v2): deps: https://example.com [preset-options]\nx!',
    )
  })

  test('records a transform that throws and keeps going', () => {
    const file = write('x.ts', 'x')
    const result = runTransforms({
      files: [file],
      transforms: [broken, bang],
      cwd: dir,
      write: false,
    })
    expect(result.errors).toEqual([
      { file: 'x.ts', transform: 'test/broken', message: 'bad input' },
    ])
    expect(result.changed[0].after).toBe(
      '// TODO(cerberus-v2): deps: https://example.com [preset-options]\nx!',
    )
  })

  test('maps edit lines to the file before the run, flag lines to the file after', () => {
    /** Flags line 3, and inserts a line at the top. */
    const first: Transform = {
      name: 'test/first',
      title: 'First',
      description: '',
      accepts: () => true,
      apply(source, context) {
        context.flag(
          3,
          'preset-options',
          'Third line',
          'https://example.com/#a',
        )
        return `// header\n${source}`
      },
    }
    /** Edits and flags the line that says `c`. */
    const second: Transform = {
      name: 'test/second',
      title: 'Second',
      description: '',
      accepts: () => true,
      apply(source, context) {
        const line = source.split('\n').indexOf('c') + 1
        context.edit(line, 'c', 'C')
        context.flag(
          line,
          'admonition-icon',
          'Seen by second',
          'https://example.com/#b',
        )
        return undefined
      },
    }
    const file = write('x.ts', 'a\nb\nc\n')
    const result = runTransforms({
      files: [file],
      transforms: [first, second],
      cwd: dir,
      write: true,
    })
    expect(readFileSync(file, 'utf8')).toBe(
      [
        '// header',
        'a',
        'b',
        '// TODO(cerberus-v2): Third line https://example.com/#a [preset-options]',
        '// TODO(cerberus-v2): Seen by second https://example.com/#b [admonition-icon]',
        'c',
        '',
      ].join('\n'),
    )
    expect(result.edits.map((e) => e.line)).toEqual([3])
    expect(result.flags.map((f) => [f.transform, f.line])).toEqual([
      ['test/first', 6],
      ['test/second', 6],
    ])
    // Only the second changed nothing itself, but its TODO counts as a change
    expect(result.changed[0].transforms).toEqual(['test/first', 'test/second'])
  })

  test('reports TODOs an earlier run left, under the transform that owns them', () => {
    const owner: Transform = {
      name: 'test/owner',
      title: 'Owner',
      description: '',
      sections: ['a'],
      accepts: () => true,
      apply: () => undefined,
    }
    const source = [
      '// TODO(cerberus-v2): Left behind https://example.com/#a',
      '// TODO(cerberus-v2): Someone else https://example.com/#z',
      'x',
      '',
    ].join('\n')
    const file = write('x.ts', source)
    const result = runTransforms({
      files: [file],
      transforms: [owner],
      cwd: dir,
      write: true,
    })
    expect(result.changed).toEqual([])
    expect(result.flags).toEqual([
      {
        transform: 'test/owner',
        rule: 'unknown',
        file: 'x.ts',
        line: 3,
        message: 'Left behind',
        url: 'https://example.com/#a',
        comment: '// TODO(cerberus-v2): Left behind https://example.com/#a',
      },
    ])
    expect(result.counts['test/owner'].flags).toBe(1)
  })

  test("reports an earlier run's TODO under the transform of its rule id", () => {
    const transform = (name: string, sections: string[]): Transform => ({
      name,
      title: name,
      description: '',
      sections,
      accepts: () => true,
      apply: () => undefined,
    })
    const comment =
      '// TODO(cerberus-v2): Gone https://example.com/#moved [admonition-icon]'
    const other =
      '// TODO(cerberus-v2): Other https://example.com/#a [no-such-rule]'
    const file = write('x.ts', `${comment}\n${other}\nx\n`)
    const result = runTransforms({
      files: [file],
      // The section owner comes first: the rule id wins over the link
      transforms: [
        transform('test/owner', ['a', 'moved']),
        transform('v2/props', []),
      ],
      cwd: dir,
      write: false,
    })
    expect(
      result.flags.map(({ transform, rule, message }) => [
        transform,
        rule,
        message,
      ]),
    ).toEqual([
      ['v2/props', 'admonition-icon', 'Gone'],
      // An id this codemod doesn't know is kept, and the link decides
      ['test/owner', 'no-such-rule', 'Other'],
    ])
  })

  test('keeps reporting a retired rule id an earlier run wrote', () => {
    // #2921 retired tag-filled-secondary-action: filled tags have the
    // palette again, so v2/props no longer flags the tag. The TODO an
    // earlier canary left is still reported, under its own id.
    const todo =
      '{/* TODO(cerberus-v2): Filled tags have no secondaryAction palette in v2: use another palette or usage="outlined". https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [tag-filled-secondary-action] */}'
    const source = [
      "import { Tag } from '@cerberus-design/react'",
      '',
      'export const A = () => (',
      '  <>',
      `    ${todo}`,
      '    <Tag palette="secondaryAction">Filled</Tag>',
      '  </>',
      ')',
      '',
    ].join('\n')
    const file = write('tag.tsx', source)
    const result = runTransforms({
      files: [file],
      transforms: [TRANSFORMS.get('v2/props') as Transform],
      cwd: dir,
      write: true,
    })
    expect(result.changed).toEqual([])
    expect(
      result.flags.map(({ transform, rule, line }) => [transform, rule, line]),
    ).toEqual([['v2/props', 'tag-filled-secondary-action', 6]])
    expect(readFileSync(file, 'utf8')).toBe(source)
  })
})
