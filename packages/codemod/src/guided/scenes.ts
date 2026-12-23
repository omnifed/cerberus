/**
 * The sketches: small before/after drawings of what a choice changes, in the
 * terminal, in the real token colors. They are fixed scenes, tested, with the
 * app's own text put in; anything without a scene is shown as code instead.
 * `preview-page.ts` renders the same scenes with the real recipe styles.
 *
 * A scene's looks are what an option can turn into. An option uses the look
 * with its own id, or the one it names.
 */
import { mix, mixSrgb } from '../tui/color'
import {
  fit,
  lineWidth,
  seg,
  space,
  truncateLine,
  type Line,
  type Seg,
} from '../tui/line'
import { t } from '../tui/widgets'
import { SKETCH_COLORS as C } from './preview-styles'

export type SceneId =
  | 'tag-gradient'
  | 'tag-closable'
  | 'field-required'
  | 'field-label'
  | 'accordion-chevron'
  | 'admonition-heading'

export type SceneValues = Record<string, string>

export interface Sketch {
  lines: Line[]
  /** What to notice, in a few words: `gradient border, plain inside`. */
  note: string
}

type Draw = (values: SceneValues, ms: number) => Sketch

export interface Scene {
  /** The values it reads, with the sample each falls back to. */
  values: SceneValues
  before: Draw
  looks: Record<string, Draw>
}

/** The most columns and rows a sketch takes. */
export const SKETCH_COLS = 34
export const SKETCH_ROWS = 6

/** A tag's text at a size that leaves room for its shape. */
const label = (text: string, max = 18): string => {
  const one = text.replace(/\s+/g, ' ').trim() || 'Tag'
  const cut = truncateLine([seg(one)], max)
  return cut.map((s) => s.text).join('')
}

/** A light that crosses the gradient every few seconds. */
const glint = (i: number, width: number, ms: number) =>
  Math.max(0, 1 - Math.abs(i - ((ms / 45) % (width * 4)) + 3) / 3) * 0.35

const across =
  ([from, to]: readonly string[], width: number, ms = 0) =>
  (i: number) =>
    mix(
      mixSrgb(from, to, width > 1 ? i / (width - 1) : 0),
      '#ffffff',
      ms ? glint(i, width, ms) : 0,
    )

/** A filled pill, three rows tall: half blocks round its corners. */
function filled(content: Line, color: (i: number) => string, pad = 3): Line[] {
  const width = lineWidth(content) + pad * 2
  const edge = (char: string): Line => [
    space(1),
    ...Array.from({ length: width - 2 }, (_, i) => seg(char, color(i + 1))),
    space(1),
  ]
  let at = 0
  const cell = (text: string, style: Omit<Seg, 'text'> = {}): Line =>
    [...text].map((char) => {
      const i = at++
      return char === ' '
        ? // A block, not a background: it survives 16-color terminals
          seg('█', color(i))
        : { ...style, text: char, bg: color(i) }
    })
  return [
    edge('▄'),
    [
      ...cell(' '.repeat(pad)),
      ...content.flatMap(({ text, ...style }) => cell(text, style)),
      ...cell(' '.repeat(pad)),
    ],
    edge('▀'),
  ]
}

/** An outlined pill: the border takes the color. */
function outlined(
  content: Line,
  color: (i: number) => string,
  pad = 2,
): Line[] {
  const width = lineWidth(content) + pad * 2 + 2
  const edge = (left: string, right: string): Line =>
    Array.from({ length: width }, (_, i) =>
      seg(i === 0 ? left : i === width - 1 ? right : '─', color(i)),
    )
  return [
    edge('╭', '╮'),
    [
      seg('│', color(0)),
      space(pad),
      ...content,
      space(pad),
      seg('│', color(width - 1)),
    ],
    edge('╰', '╯'),
  ]
}

const gradientOf = (values: SceneValues) =>
  C.gradients[values.gradient] ?? C.gradients['charon-dark']
const paletteOf = (name: string) => C.palettes[name] ?? C.palettes.info

const solid = (color: string) => () => color
const bold = (text: string, color: string): Line => [
  seg(text, color, { bold: true }),
]

const inputBox = (width = 26): Line[] =>
  [
    [seg(`┌${'─'.repeat(width - 2)}┐`, C.page.border)],
    [seg('│', C.page.border), space(width - 2), seg('│', C.page.border)],
    [seg(`└${'─'.repeat(width - 2)}┘`, C.page.border)],
  ].map((line) =>
    // The real border is too dark to see on a terminal's background
    line.map((s) =>
      s.fg ? { ...s, fg: mix(C.page.border, C.page.muted, 0.45) } : s,
    ),
  )

const gradientFill =
  (note: string): Draw =>
  (values, ms) => {
    const text = label(values.text)
    const gradient = gradientOf(values)
    return {
      lines: filled(
        bold(text, gradient[2]),
        across(gradient, text.length + 6, ms),
      ),
      note,
    }
  }

const closableTag =
  (name: string): Draw =>
  ({ text }) => {
    const colors = C.closable[name]
    return {
      lines: outlinedFill(
        [seg(`${label(text)}  `, colors.text), seg('✕', colors.text)],
        colors,
      ),
      note: `${name}, thin border`,
    }
  }

/** A filled pill with a border in another color. */
function outlinedFill(
  content: Line,
  colors: { bg: string; border: string },
): Line[] {
  const [top, middle, bottom] = outlined(content, solid(colors.border))
  return [
    top,
    middle.map((s, i) =>
      i === 0 || i === middle.length - 1 ? s : { ...s, bg: colors.bg },
    ),
    bottom,
  ]
}

const requiredField =
  (mark: string, note: string): Draw =>
  ({ label: name }) => ({
    lines: [
      // The label spans the field, with the mark at its end
      [
        ...fit([seg(label(name, 14), C.page.text)], 26 - mark.length),
        seg(mark, C.page.muted),
      ],
      ...inputBox(),
    ],
    note,
  })

const chevron =
  (glyph: string, note: string): Draw =>
  ({ heading, second }) => {
    const width = 28
    const item = (text: string): Line => [
      ...fit([seg(label(text, width - 6), C.page.text)], width - 3),
      seg(glyph, t.a40, { bold: glyph === '▼' }),
    ]
    const rule: Line = [seg('─'.repeat(width), t.rule)]
    return { lines: [item(heading), rule, item(second), rule], note }
  }

const callout = (rows: Line[]): Line[] =>
  rows.map((line, i) => [
    seg('┃ ', C.palettes.info.border),
    seg(i === 0 ? '●  ' : '   ', C.palettes.info.border),
    ...line,
  ])

export const SCENES: Record<SceneId, Scene> = {
  'tag-gradient': {
    values: { text: 'New', gradient: 'charon-dark', palette: 'page' },
    before: gradientFill('gradient fill'),
    looks: {
      filled: gradientFill('the same gradient fill'),
      outlined: (values, ms) => {
        const text = label(values.text)
        return {
          lines: outlined(
            bold(text, C.page.text),
            across(gradientOf(values), text.length + 6, ms),
          ),
          note: 'gradient border, plain inside',
        }
      },
    },
  },
  'tag-closable': {
    values: { text: 'Draft', palette: 'info' },
    before: ({ text, palette }) => {
      const colors = paletteOf(palette)
      return {
        lines: filled(
          [seg(`${label(text)}  `, colors.text), seg('✕', colors.text)],
          solid(colors.bg),
          2,
        ),
        note: `${palette} fill`,
      }
    },
    looks: {
      secondaryAction: closableTag('secondaryAction'),
      page: closableTag('page'),
      danger: closableTag('danger'),
      plain: ({ text, palette }) => {
        const colors = paletteOf(palette)
        return {
          lines: filled([seg(label(text), colors.text)], solid(colors.bg)),
          note: `${palette} fill, can’t be closed`,
        }
      },
    },
  },
  'field-required': {
    values: { label: 'Email' },
    before: requiredField('(required)', 'says (required)'),
    looks: {
      star: requiredField('*', 'a star instead'),
      required: requiredField('(required)', 'as in v1'),
    },
  },
  'field-label': {
    values: { label: 'Email' },
    before: ({ label: name }) => ({
      lines: [...inputBox(), [seg(label(name), C.page.text)]],
      note: 'the label is under the input',
    }),
    looks: {
      above: ({ label: name }) => ({
        lines: [[seg(label(name), C.page.text)], ...inputBox()],
        note: 'the label moves above it',
      }),
      kept: ({ label: name }) => ({
        lines: [...inputBox(), [seg(label(name), C.page.text)]],
        note: 'as in v1',
      }),
    },
  },
  'accordion-chevron': {
    values: { heading: 'Billing', second: 'Shipping' },
    before: chevron('▼', '24px chevron'),
    looks: {
      small: chevron('▾', '16px chevron'),
      large: chevron('▼', '24px, as in v1'),
    },
  },
  'admonition-heading': {
    values: { heading: 'Heads up', text: 'Your trial ends soon.' },
    before: ({ heading, text }) => ({
      lines: callout([
        [seg(label(text, 26), C.page.muted)],
        bold(label(heading, 26), C.page.text),
      ]),
      note: 'the heading is in the text',
    }),
    looks: {
      above: ({ heading, text }) => ({
        lines: callout([
          bold(label(heading, 26), C.page.text),
          [seg(label(text, 26), C.page.muted)],
        ]),
        note: 'the heading moves on top',
      }),
      kept: ({ heading, text }) => ({
        lines: callout([
          [seg(label(text, 26), C.page.muted)],
          bold(label(heading, 26), C.page.text),
        ]),
        note: 'as in v1',
      }),
    },
  },
}

/** Values for a scene: the site's own, over the samples. */
export const sceneValues = (scene: Scene, values?: SceneValues): SceneValues =>
  Object.fromEntries(
    Object.entries(scene.values).map(([key, sample]) => [
      key,
      values?.[key]?.trim() || sample,
    ]),
  )
