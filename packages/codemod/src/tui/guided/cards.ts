/**
 * The two ways to finish, side by side: the summary's next steps. Same work,
 * same previews, same checks; only who does the middle differs. Claude Code is
 * the recommended one when it's installed.
 */
import { mix } from '../color'
import { fit, seg, space, type Line, type Seg } from '../line'
import { clamp, easeOut } from '../math'
import { t, type Page } from '../widgets'
import { beside, wrap } from './chrome'

export interface Outlook {
  /** TODOs with one right answer: the codemod fixes them. */
  automatic: number
  /** TODOs that need an edit or a yes. */
  guided: number
  /** Questions with previews, and the TODOs they settle. */
  choices: number
  choicePlaces: number
  /** Parts that will throw: no root around them. */
  crashes?: number
}

export interface PathsModel {
  cursor: 0 | 1
  /** Whether Claude Code is installed. */
  claude: boolean
  outlook: Outlook
  /** When the cursor last moved, on the screen's clock. */
  movedAt?: number
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** A list in words: `a, b and c`. */
const listed = (items: string[]) =>
  items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

function cards({ claude, outlook }: PathsModel) {
  const { guided, choices, crashes = 0 } = outlook
  const crash = crashes
    ? [`${plural(crashes, 'crash').replace(/hs$/, 'hes')}`]
    : []
  const todos = guided ? [plural(guided, 'TODO')] : []
  const choose = choices ? `make ${plural(choices, 'choice')}` : 'choose'
  return [
    {
      title: claude ? 'Finish with Claude Code' : 'Finish with your agent',
      lead: claude
        ? 'Claude edits. You choose.'
        : 'Your agent edits. You choose.',
      points: [
        `${claude ? 'Claude' : 'It'} fixes ${listed([...todos, ...crash, 'the type errors'])}`,
        `You ${choose} from a before and after`,
        claude ? 'Opens Claude Code here' : 'Copies the prompt to paste',
      ],
      button: claude ? 'Start with Claude' : 'Start with your agent',
      badge: claude ? 'RECOMMENDED' : '',
    },
    {
      title: 'Finish by hand',
      lead: 'You edit and choose. No AI.',
      points: [
        guided || crashes
          ? `${listed([...todos, ...crash])}, each with its code and a suggestion`
          : 'Each type error with its code and a hint',
        `You ${choose} from a before and after`,
        'One card at a time: stop whenever you like',
      ],
      button: 'Start by hand',
      badge: '',
    },
  ]
}

function card(
  content: {
    title: string
    lead: string
    points: string[]
    button: string
    badge: string
  },
  options: {
    width: number
    active: boolean
    k: number
    ms: number
    moved: number
    compact: boolean
    height: number
  },
): Line[] {
  const { width, active, k, ms, moved, compact, height } = options
  const inner = width - 6
  // The active border carries a slow light, like the progress bars
  const edge = (i: number) => {
    if (!active) return mix(t.bg, t.rule, k)
    const wave = Math.max(
      0,
      1 - Math.abs(i - ((ms / 28) % (width * 2.4)) + 6) / 6,
    )
    const flash = clamp(1 - moved / 260)
    return mix(t.bg, mix(mix(t.a70, t.a30, wave * 0.9), t.a20, flash), k)
  }
  const rule = (a: string, b: string): Line =>
    Array.from({ length: width }, (_, i): Seg =>
      seg(i === 0 ? a : i === width - 1 ? b : '─', edge(i)),
    )
  const show = (color: string) => mix(t.bg, color, k)
  const lines: Line[] = [
    [
      seg(active ? '› ' : '  ', show(t.a40), { bold: true }),
      seg(content.title, show(active ? t.a20 : t.sub), { bold: true }),
    ],
    [space(2), seg(content.lead, show(active ? t.sub : t.muted))],
    ...(compact ? [] : [[] as Line]),
    ...content.points.flatMap((point) =>
      wrap(point, inner - 4).map((text, i): Line => [
        space(2),
        seg(i ? '  ' : '· ', show(active ? t.a60 : t.faint)),
        seg(text, show(active ? t.text : t.muted)),
      ]),
    ),
  ]
  while (lines.length < height) lines.push([])
  if (!compact) {
    const lit = active ? mix(t.a60, t.a30, (Math.sin(ms / 420) + 1) / 2) : ''
    lines.push(
      [],
      [
        space(2),
        active
          ? seg(`  ${content.button}  ↵  `, show(t.surface), {
              bg: mix(t.bg, lit, k),
              bold: true,
            })
          : seg(`  ${content.button}     `, show(t.muted), {
              bg: mix(t.bg, t.rule, k * 0.7),
            }),
      ],
    )
  }
  const bg = active && k > 0.98 ? t.surface : undefined
  // The badge sits in the top edge, lit whichever card is picked
  const badge = content.badge ? ` ★ ${content.badge} ` : ''
  const from = width - badge.length - 3
  const topEdge = rule('╭', '╮')
  return [
    badge
      ? [
          ...topEdge.slice(0, from),
          seg(badge, show(t.surface), { bg: show(t.a50), bold: true }),
          ...topEdge.slice(from + badge.length),
        ]
      : topEdge,
    ...lines.map((line): Line => [
      seg('│', edge(0)),
      ...fit([space(2), ...line], width - 2).map((s) => ({
        ...s,
        bg: s.bg ?? bg,
      })),
      seg('│', edge(width - 1)),
    ]),
    rule('╰', '╯'),
  ]
}

/** The cards, drawn from `at`. They stack when the window is narrow. */
export function pathCards(
  page: Page,
  model: PathsModel,
  ms: number,
  at = 0,
  compact = false,
): Line[] {
  const full = page.w + 6
  const stacked = page.w < 66
  const gap = 2
  const width = stacked ? full : Math.floor((full - gap) / 2)
  const content = cards(model)
  const heights = content.map(
    (item) =>
      (compact ? 2 : 3) +
      item.points.flatMap((point) => wrap(point, width - 10)).length,
  )
  const [left, right] = content.map((item, i) =>
    card(item, {
      width,
      active: model.cursor === i,
      k: easeOut((ms - at - i * 90) / 420),
      ms: ms - at,
      moved: model.movedAt === undefined ? 1e9 : ms - model.movedAt,
      compact,
      height: stacked ? heights[i] : Math.max(...heights),
    }),
  )
  const lines = stacked
    ? [...left, ...right]
    : beside(left, right, [width, width], gap)
  return lines.map((line) => [space(page.pad - 3), ...line])
}

/** What both paths share, in a line above the cards. */
export function sharedLine({ outlook }: PathsModel): string {
  const does = [
    'upgrades the packages',
    ...(outlook.automatic
      ? [`fixes ${plural(outlook.automatic, 'TODO')} for you`]
      : []),
    'checks the result',
  ]
  return `Either way, the codemod ${listed(does)}.`
}
