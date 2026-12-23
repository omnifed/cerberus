import { describe, expect, test } from 'bun:test'
import { transformerDiffLines } from '../../docs/lib/shiki-diff'

/** Runs the two hooks the way Shiki does, without highlighting. */
function run(source: string, meta?: string, always = false) {
  const transformer = transformerDiffLines({ always }) as any
  const code = transformer.preprocess(source, {
    meta: meta === undefined ? undefined : { __raw: meta },
  })
  const lines = source.split('\n').map((_, i) => {
    const node = { properties: {} as Record<string, string>, children: [] }
    transformer.line(node, i + 1)
    return node as any
  })
  return { code, lines }
}

const DIFF = '- const a = 1\n+ const a = 2\n  run(a)'

describe('transformerDiffLines', () => {
  test('takes the signs off, so the code highlights as itself', () => {
    expect(run(DIFF, 'diff title="a.ts"').code).toBe(
      'const a = 1\nconst a = 2\nrun(a)',
    )
  })

  test('marks each line, and says it for a screen reader', () => {
    const { lines } = run(DIFF, 'diff')
    expect(lines.map((line) => line.properties['data-diff'])).toEqual([
      'remove',
      'add',
      'same',
    ])
    expect(lines.map((line) => line.children[0]?.children[0].value)).toEqual([
      'Removed: ',
      'Added: ',
      undefined,
    ])
  })

  test('leaves other blocks alone', () => {
    for (const meta of [undefined, 'title="different.ts"']) {
      const { code, lines } = run(DIFF, meta)
      expect(code).toBeUndefined()
      expect(lines[0].properties).toEqual({})
    }
  })

  test('can read every block as a diff', () => {
    expect(run(DIFF, undefined, true).code).toStartWith('const a = 1\n')
  })
})
