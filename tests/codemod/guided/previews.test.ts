/** The two previews show the same choices: the sketch and the browser page. */
import { SCENE_HTML, previewPage, type Choice } from '@cerberus-design/codemod'
import {
  SCENES,
  SKETCH_COLS,
  SKETCH_ROWS,
  choiceFrame,
  lineWidth,
  plain,
} from '@cerberus-design/codemod/tui'
import { describe, expect, test } from 'bun:test'

describe('previews', () => {
  test('the page has every scene and look the sketches have', () => {
    expect(Object.keys(SCENE_HTML).sort()).toEqual(Object.keys(SCENES).sort())
    for (const [id, scene] of Object.entries(SCENES)) {
      expect(
        Object.keys(SCENE_HTML[id as keyof typeof SCENES].looks).sort(),
      ).toEqual(Object.keys(scene.looks).sort())
    }
  })

  test('every sketch fits its frame, with long text too', () => {
    for (const scene of Object.values(SCENES)) {
      const long = Object.fromEntries(
        Object.entries(scene.values).map(([key, value]) => [
          key,
          key === 'gradient' || key === 'palette'
            ? value
            : 'Long text '.repeat(9),
        ]),
      )
      for (const values of [scene.values, long]) {
        for (const draw of [scene.before, ...Object.values(scene.looks)]) {
          const { lines, note } = draw(values, 0)
          expect(note).toBeTruthy()
          expect(lines.length).toBeLessThanOrEqual(SKETCH_ROWS)
          for (const line of lines) {
            expect(lineWidth(line)).toBeLessThanOrEqual(SKETCH_COLS)
          }
        }
      }
    }
  })

  test('before and after differ, in the sketch', () => {
    for (const [id, scene] of Object.entries(SCENES)) {
      const before = JSON.stringify(scene.before(scene.values, 0).lines)
      const after = Object.values(scene.looks).map((draw) =>
        JSON.stringify(draw(scene.values, 0).lines),
      )
      expect([id, after.some((lines) => lines !== before)]).toEqual([id, true])
    }
  })

  test('text from the app is escaped', () => {
    const html = previewPage(
      [
        {
          id: 'x',
          title: '<script>alert(1)</script>',
          why: 'w',
          sites: [
            {
              file: 'a.tsx',
              line: 1,
              values: { text: '<img src=x onerror=alert(1)>' },
            },
          ],
          preview: { scene: 'tag-gradient' },
          options: [
            { id: 'outlined', label: 'A', detail: 'a', apply: 'codemod' },
            { id: 'filled', label: 'B', detail: 'b', apply: 'codemod' },
          ],
          answer: null,
          status: 'open',
        },
      ],
      '"><b>app',
    )
    expect(html).not.toContain('<script>alert(1)')
    expect(html).not.toContain('<img src=x')
    expect(html).not.toContain('"><b>app')
  })
})

describe('the Choose screen', () => {
  const site = {
    key: 'k',
    file: 'src/a.tsx',
    line: 12,
    kind: 'x',
    text: 'x',
    message: 'x',
  }
  const common = {
    id: 'x',
    title: 'A choice',
    why: 'Two parts disagree.',
    sites: [site],
  }
  const choices = [
    // Like the ones an agent adds: code instead of a scene
    {
      ...common,
      preview: { before: '<Dialog size="sm">' },
      options: [
        { id: 'a', label: 'Small', detail: 'As today.', after: '<Dialog>' },
        { id: 'b', label: 'Large', detail: 'As asked.', after: '<Dialog lg>' },
      ],
    },
    ...Object.entries(SCENES).map(([scene, { looks }]) => ({
      ...common,
      preview: { scene },
      options: Object.keys(looks).map((id) => ({ id, label: id, detail: id })),
    })),
  ] as unknown as Choice[]
  const draw = (choice: Choice, cols: number, rows: number) =>
    choiceFrame(
      {
        target: 'v2.1',
        app: 'apps/admin',
        path: 'agent',
        stage: 'choose',
        canUndo: true,
      },
      {
        choice,
        cursor: 0,
        index: 1,
        total: 2,
        places: false,
        at: 0,
        movedAt: 0,
      },
      { cols, rows, ms: 5000 },
    ).map(plain)

  test('offers the browser for every choice, code ones too', () => {
    for (const choice of choices) {
      const shown = draw(choice, 120, 46).join('\n')
      expect(shown).toContain(' p  Open in your browser')
      expect(shown).toContain(
        'scene' in choice.preview ? 'The real styles' : 'The code side by side',
      )
    }
  })

  test('fits 80x24 without cutting a sketch', () => {
    for (const choice of choices) {
      const lines = draw(choice, 80, 24)
      expect(lines.length).toBeLessThan(24)
      expect(lines.join('\n')).toContain('p browser')
      if (!('scene' in choice.preview)) continue
      const scene = SCENES[choice.preview.scene]
      for (const line of scene.before(scene.values, 5000).lines) {
        const text = plain(line).trim()
        if (text) expect(lines.join('\n')).toContain(text)
      }
    }
  })
})
