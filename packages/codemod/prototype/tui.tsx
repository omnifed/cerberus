// Approved TUI prototype for @cerberus-design/codemod (issue #2896). Throwaway: the
// real TUI is rebuilt inside the package. See README.md.
//   Live:    bun tui.tsx                      (↑↓ move · space toggle · enter run · q quit)
//   Static:  bun tui.tsx --static <select|run|summary> [--t=ms] [--cols=N] [--rows=N]
//   Frames:  bun tui.tsx --frames=<screen>:<from>:<to>:<step> --cols=N   (\f between frames)
import React, { useEffect, useState } from 'react'
import { render, Box, Text, useApp, useInput, useStdin } from 'ink'
import { splashFrame, makeSnarls } from './art/splash.mjs'

// Acheron, dark mode (from @cerberus/tokens)
const t = {
  bg: '#0e0d0c',
  text: '#f4f3f2',
  sub: '#b4b3b2',
  muted: '#8f8d8b',
  faint: '#6a6764',
  rule: '#373431',
  surface: '#1b1a19',
  a10: '#fdf6ed',
  a20: '#fbeddb',
  a30: '#f7dcb7',
  a40: '#f4ca93',
  a50: '#f0b86f',
  a60: '#eca64b',
  a70: '#bd853c',
  a80: '#8e642d',
  a90: '#5e431e',
  hot: '#fffaf2',
}
const hex = (h: string) => [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16))
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const mix = (a: string, b: string, k: number) =>
  '#' +
  hex(a)
    .map((v, i) =>
      Math.round(v + (hex(b)[i] - v) * clamp(k))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
const easeOut = (k: number) => 1 - Math.pow(1 - clamp(k), 3)

// --- Args and terminal size ---------------------------------------------
const args = process.argv.slice(2)
const arg = (name: string) =>
  args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
const STATIC = args.includes('--static')
const FRAMES = arg('frames')
type Screen = 'select' | 'run' | 'summary'
const START = (args.find((a) => !a.startsWith('--')) ?? 'select') as Screen
const COLS = Math.max(80, Number(arg('cols') ?? process.stdout.columns ?? 100))
const ROWS = Number(arg('rows') ?? process.stdout.rows ?? 60)
const PAD = 5 // left/right page margin; panels hang their border 3 cols into it
const W = COLS - PAD * 2
const SEED = STATIC || FRAMES ? 7 : Math.floor(Math.random() * 1e6) + 1
const SNARLS = makeSnarls(SEED)
// The full splash needs ~64 rows. Ink redraws everything each frame and
// flickers when output is taller than the window, so short windows get the
// compact splash (wordmark + embers, no dog).
const FULL_SPLASH = ROWS >= 60

// --- Clock ---------------------------------------------------------------
function useClock(fixed?: number, fps = 24) {
  const [ms, setMs] = useState(fixed ?? 0)
  useEffect(() => {
    if (fixed !== undefined) return
    const t0 = Date.now()
    const id = setInterval(() => setMs(Date.now() - t0), 1000 / fps)
    return () => clearInterval(id)
  }, [fixed, fps])
  return fixed ?? ms
}

// --- Primitives ----------------------------------------------------------
const Gap = ({ n = 1 }: { n?: number }) => <Box height={n} />

/** Renders children once `ms` passes `at`; holds the line until then so nothing jumps */
function Reveal({
  ms,
  at,
  children,
  h = 1,
}: {
  ms: number
  at: number
  children: React.ReactNode
  h?: number
}) {
  return ms >= at ? <>{children}</> : <Box height={h} />
}

function DotRule({
  label,
  width = W,
  k = 1,
}: {
  label?: string
  width?: number
  k?: number
}) {
  const n = width - (label ? label.length + 3 : 0)
  const drawn = Math.floor(n * easeOut(k))
  return (
    <Text>
      {label && (
        <Text color={mix(t.bg, t.a60, k * 3)}>
          {label.toUpperCase() + '   '}
        </Text>
      )}
      {Array.from({ length: n }, (_, i) => {
        const f = i / n
        return (
          <Text key={i} color={mix(t.a80, t.surface, f * 1.15)}>
            {i < drawn && f < 0.92 ? '⠒' : ' '}
          </Text>
        )
      })}
    </Text>
  )
}

/**
 * Action panel. The border sits in the page margin, so the title lines up
 * with section labels (PREFLIGHT) and the content lines up with their rows.
 * `ms`/`at` animate it in: the top edge draws left to right, the frame fades up.
 */
function Panel({
  title,
  cta,
  children,
  aside,
  ms = 1e9,
  at = 0,
  flash = 0,
}: {
  title: string
  cta?: boolean
  children: React.ReactNode
  aside?: string
  ms?: number
  at?: number
  flash?: number
}) {
  const k = clamp((ms - at) / 420)
  const base = cta ? t.a70 : t.a90
  const edge = mix(base, t.a40, flash)
  const border = mix(t.bg, edge, easeOut(k * 1.4)) // top edge: draws in
  const frame = mix(t.bg, edge, k * k) // sides and bottom: fade up behind it
  const titleC = mix(
    t.bg,
    mix(cta ? t.a50 : t.a70, t.a20, flash),
    easeOut(k * 2),
  )
  const label = ` ${title.toUpperCase()} `
  const asideTxt = aside ? ` ${aside} ` : ''
  const width = W + 6
  const fill = width - 2 - 1 - label.length - asideTxt.length - 1
  const segs: [string, string, boolean?][] = [
    ['╭─', border],
    [label, titleC, cta],
    ['─'.repeat(Math.max(0, fill)), border],
    [asideTxt, mix(t.bg, t.muted, k)],
    ['─╮', border],
  ]
  const budget = Math.floor(width * easeOut(k))
  const starts = segs.map((_, i) =>
    segs.slice(0, i).reduce((n, [str]) => n + str.length, 0),
  )
  return (
    <Box flexDirection="column" width={width} marginLeft={-3}>
      <Text>
        {segs.map(([s, c, b], i) => {
          const part = s.slice(0, Math.max(0, budget - starts[i]))
          return (
            <Text key={i} color={c} bold={b}>
              {part.padEnd(s.length)}
            </Text>
          )
        })}
      </Text>
      <Box
        borderStyle="round"
        borderTop={false}
        borderColor={frame}
        width={width}
        paddingX={2}
        flexDirection="column"
      >
        <Gap />
        {children}
        <Gap />
      </Box>
    </Box>
  )
}

function Keys({
  items,
}: {
  items: { k: string; label: string; primary?: boolean }[]
}) {
  return (
    <Box gap={4}>
      {items.map((it) => (
        <Text key={it.k}>
          <Text color={it.primary ? t.a30 : t.sub} bold={it.primary}>
            {it.k}
          </Text>
          <Text color={it.primary ? t.a60 : t.faint}>{` ${it.label}`}</Text>
        </Text>
      ))}
    </Box>
  )
}

function Header({ right }: { right?: string }) {
  return (
    <Box justifyContent="space-between" width={W}>
      <Text>
        <Text color={t.a60}>⣿⣿ </Text>
        <Text color={t.text} bold>
          cerberus
        </Text>
        <Text color={t.muted}>{'  codemod'}</Text>
      </Text>
      <Text>
        <Text color={t.a70}>v1.9</Text>
        <Text color={t.faint}>{'  →  '}</Text>
        <Text color={t.a40}>v2.1</Text>
        {right && <Text color={t.muted}>{`   ·   ${right}`}</Text>}
      </Text>
    </Box>
  )
}

const SPIN = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'

// --- Splash ----------------------------------------------------------------
function Splash({ ms }: { ms: number }) {
  // Full terminal width: the ember field runs edge to edge, behind everything
  const lines = splashFrame({
    width: COLS,
    ms,
    seed: SEED,
    snarls: SNARLS,
    logo: FULL_SPLASH,
  })
  const sub = clamp((ms - 1900) / 500)
  return (
    <Box flexDirection="column" marginLeft={-PAD} width={COLS}>
      {lines.map((l: string, i: number) => (
        <Text key={i}>{l}</Text>
      ))}
      <Box justifyContent="center" width={COLS}>
        <Text>
          <Text color={mix(t.bg, t.muted, sub)}>codemod</Text>
          <Text color={mix(t.bg, t.rule, sub)}>{'   ·   '}</Text>
          <Text color={mix(t.bg, t.a70, sub)}>v1.9</Text>
          <Text color={mix(t.bg, t.faint, sub)}>{'  →  '}</Text>
          <Text color={mix(t.bg, t.a40, sub)}>v2.1</Text>
          <Text color={mix(t.bg, t.rule, sub)}>{'   ·   '}</Text>
          <Text color={mix(t.bg, t.muted, sub)}>
            @cerberus-design/codemod 2.1.0
          </Text>
        </Text>
      </Box>
    </Box>
  )
}

// --- Data ----------------------------------------------------------------
const TRANSFORMS = [
  {
    name: 'imports',
    desc: 'Namespaces, renamed parts, deep import paths',
    changes: 412,
    files: 96,
  },
  {
    name: 'config',
    desc: 'createCerberusPreset() → designSystem',
    changes: 1,
    files: 1,
  },
  {
    name: 'styling',
    desc: 'Conditions, font variables, color modes, styled',
    changes: 38,
    files: 14,
  },
  {
    name: 'props',
    desc: 'Button shape, Table caption, Text as → cerberus.*',
    changes: 27,
    files: 19,
  },
]
const SHADES = [t.a50, t.a30, t.a70, t.a90]

// --- Select ----------------------------------------------------------------
const UI_AT = 1900 // the page builds in under the splash

function Select({
  ms,
  cursor,
  on,
}: {
  ms: number
  cursor: number
  on: boolean[]
}) {
  const total = TRANSFORMS.reduce((s, tr, i) => s + (on[i] ? tr.changes : 0), 0)
  const checks = [
    ['Git tree is clean', 'main  ·  865cf58'],
    ['@cerberus-design/react 1.9.0', 'from package.json'],
    ['1,284 files scanned', '211 import Cerberus  ·  0.8s'],
  ]
  // Caret: on 530ms / off 530ms, like a terminal cursor
  const caretOn = Math.floor(ms / 530) % 2 === 0
  const numW = 8
  return (
    <Box flexDirection="column">
      <Splash ms={ms} />
      <Gap n={2} />
      <DotRule label="Preflight" k={clamp((ms - UI_AT) / 600)} />
      <Gap />
      {checks.map(([a, b], i) => {
        const at = UI_AT + 250 + i * 220
        const done = ms >= at + 260
        return (
          <Reveal key={a} ms={ms} at={at}>
            <Box width={W}>
              <Box width={4}>
                <Text color={done ? t.a60 : t.a40}>
                  {done ? '✓' : SPIN[Math.floor(ms / 80) % SPIN.length]}
                </Text>
              </Box>
              <Box width={36}>
                <Text color={done ? t.text : t.sub}>{a}</Text>
              </Box>
              <Text color={done ? t.muted : t.faint}>
                {done ? b : 'checking…'}
              </Text>
            </Box>
          </Reveal>
        )
      })}
      <Gap n={2} />
      <Panel
        title="Transforms"
        cta
        aside={`${on.filter(Boolean).length} of 4 selected`}
        ms={ms}
        at={UI_AT + 1000}
      >
        <Reveal ms={ms} at={UI_AT + 1250}>
          <Box>
            <Box flexGrow={1} />
            <Box width={numW} justifyContent="flex-end">
              <Text color={t.faint}>edits</Text>
            </Box>
            <Box width={numW} justifyContent="flex-end">
              <Text color={t.faint}>files</Text>
            </Box>
          </Box>
        </Reveal>
        <Gap />
        {TRANSFORMS.map((tr, i) => {
          const active = i === cursor
          const sel = on[i]
          return (
            <Reveal key={tr.name} ms={ms} at={UI_AT + 1250 + i * 110}>
              <Box
                backgroundColor={active ? t.surface : undefined}
                marginLeft={-1}
                paddingLeft={1}
                marginRight={-1}
                paddingRight={1}
              >
                <Box width={2}>
                  <Text color={t.a50}>{active && caretOn ? '›' : ' '}</Text>
                </Box>
                <Box width={2}>
                  <Text color={sel ? t.a60 : t.faint}>{sel ? '◆' : '◇'}</Text>
                </Box>
                <Box width={16}>
                  <Text
                    color={!sel ? t.faint : active ? t.a20 : t.text}
                    bold={active && sel}
                  >
                    <Text color={active ? t.muted : t.faint}>v2/</Text>
                    {tr.name}
                  </Text>
                </Box>
                <Box flexGrow={1}>
                  <Text color={!sel ? t.faint : active ? t.sub : t.muted}>
                    {tr.desc}
                  </Text>
                </Box>
                <Box width={numW} justifyContent="flex-end">
                  <Text color={sel ? (active ? t.a30 : t.a40) : t.faint}>
                    {String(tr.changes)}
                  </Text>
                </Box>
                <Box width={numW} justifyContent="flex-end">
                  <Text color={active ? t.sub : t.faint}>
                    {String(tr.files)}
                  </Text>
                </Box>
              </Box>
            </Reveal>
          )
        })}
        <Gap />
        <Reveal ms={ms} at={UI_AT + 1800}>
          <Box>
            <Box width={4} />
            <Text color={t.muted}>
              <Text color={t.a50}>23</Text> places need a decision. They get a{' '}
              <Text color={t.a40}>TODO(cerberus-v2)</Text> comment you can
              search for.
            </Text>
          </Box>
        </Reveal>
      </Panel>
      <Gap />
      <Reveal ms={ms} at={UI_AT + 2000}>
        <Keys
          items={[
            { k: 'enter', label: `run ${total} changes`, primary: true },
            { k: '↑↓', label: 'move' },
            { k: 'space', label: 'toggle' },
            { k: 'd', label: 'preview diff' },
            { k: 'q', label: 'quit' },
          ]}
        />
      </Reveal>
    </Box>
  )
}

// --- Run -------------------------------------------------------------------
function DotBar({
  value,
  width,
  live,
  ms,
}: {
  value: number
  width: number
  live?: boolean
  ms: number
}) {
  const exact = value * width
  const filled = Math.floor(exact)
  return (
    <Text>
      {Array.from({ length: width }, (_, i) => {
        if (i < filled) {
          // A soft highlight travels along the lit part while it is running
          const wave = live
            ? Math.max(0, 1 - Math.abs(i - ((ms / 40) % (filled + 8)) + 4) / 4)
            : 0
          return (
            <Text
              key={i}
              color={mix(
                mix(t.a80, t.a40, filled <= 1 ? 1 : i / (filled - 1)),
                t.a20,
                wave * 0.8,
              )}
            >
              ⠶
            </Text>
          )
        }
        if (i === filled && live && value < 1)
          return (
            <Text key={i} color={t.a20}>
              {exact - filled > 0.5 ? '⠶' : '⠆'}
            </Text>
          )
        return (
          <Text key={i} color={t.rule}>
            ⠒
          </Text>
        )
      })}
    </Text>
  )
}

const RUN_PLAN = [
  { name: 'imports', from: 0, to: 2000, note: '412 changes' },
  { name: 'config', from: 2000, to: 2250, note: '1 change' },
  { name: 'styling', from: 2250, to: 3700, note: '38 changes' },
  { name: 'props', from: 3700, to: 4700, note: '27 changes' },
]
const RUN_DONE = 4700
const EDITS: Record<string, [string, string, string][]> = {
  imports: [
    ['components/nav/main-nav.tsx', 'FieldParts.Input', 'Field.Input'],
    ['app/(app)/settings/page.tsx', '<DialogProvider>', '<Dialog.Root>'],
    ['ui/data-table.tsx', 'TableParts.Root', 'Table.Root'],
    [
      'components/forms/date-range.tsx',
      'DatePickerInput',
      'DatePicker.InputGroup',
    ],
    ['ui/primitives.ts', 'createCerberusPrimitive', 'cerberus()'],
    [
      'components/layout/shell.tsx',
      "cerberus from 'styled-system/jsx'",
      'styled',
    ],
    ['features/billing/plan-tabs.tsx', 'TabsParts.List', 'Tabs.List'],
    ['components/menus/user-menu.tsx', 'MenuParts.Content', 'Menu.Content'],
  ],
  config: [
    ['panda.config.ts', 'presets: [createCerberusPreset()]', 'designSystem'],
  ],
  styling: [
    ['app/layout.tsx', '--font-poppins', '--font-body'],
    ['styles/global.css', '--font-recursive', '--font-mono'],
    [
      'components/theme-toggle.tsx',
      'data-color-mode="dark"',
      'className="dark"',
    ],
    ['ui/card.tsx', '_darkMode', '_dark'],
    ['ui/badge.tsx', '_cerberusTheme', '_themeCerberus'],
    ['features/reports/chart.tsx', '_lightMode', '_light'],
  ],
  props: [
    ['ui/button-group.tsx', 'shape="default"', 'shape="squared"'],
    [
      'features/audit/log-table.tsx',
      '<Table.Root caption=…>',
      '<Table caption=…>',
    ],
    ['app/(marketing)/page.tsx', '<Text as="h1">', '<cerberus.h1>'],
    ['components/empty-state.tsx', '<Text as="p">', '<cerberus.p>'],
    ['features/onboarding/steps.tsx', 'shape="default"', 'shape="squared"'],
    [
      'app/(app)/team/members.tsx',
      '<Table.Root caption=…>',
      '<Table caption=…>',
    ],
    ['components/page-header.tsx', '<Text as="h2">', '<cerberus.h2>'],
    ['ui/confirm-dialog.tsx', 'shape="default"', 'shape="squared"'],
  ],
}
const EDIT_EVERY = 140
/** The edit stream: one entry every EDIT_EVERY ms, drawn from whichever transform is running */
function editsUntil(ms: number) {
  const out: { tr: string; e: [string, string, string]; at: number }[] = []
  for (let at = 60; at <= Math.min(ms, RUN_DONE - 20); at += EDIT_EVERY) {
    const r = RUN_PLAN.find((p) => at >= p.from && at < p.to)!
    const pool = EDITS[r.name]
    const e = pool[Math.floor(at / EDIT_EVERY) % pool.length]
    if (out.length && out[out.length - 1].e === e) continue // a one-edit transform shows once
    out.push({ tr: r.name, e, at })
  }
  return out
}

function Run({ ms }: { ms: number }) {
  const spin = SPIN[Math.floor(ms / 80) % SPIN.length]
  const pct = clamp(ms / RUN_DONE)
  const barW = Math.max(20, W - (4 + 14 + 6 + 4 + 16))
  const feed = editsUntil(ms).slice(-6)
  return (
    <Box flexDirection="column">
      <Header right="./src" />
      <Gap n={2} />
      <DotRule label="Migrating" />
      <Gap />
      {RUN_PLAN.map((r, i) => {
        const v = clamp((ms - r.from) / (r.to - r.from))
        const state = v >= 1 ? 'done' : v > 0 ? 'run' : 'wait'
        const doneAt = r.to
        const pop = state === 'done' ? clamp(1 - (ms - doneAt) / 500) : 0 // check flashes as it lands
        return (
          <Box key={r.name} flexDirection="column">
            <Box width={W}>
              <Box width={4}>
                <Text
                  color={state === 'wait' ? t.rule : mix(t.a60, t.hot, pop)}
                >
                  {state === 'done' ? '✓' : state === 'run' ? spin : '·'}
                </Text>
              </Box>
              <Box width={14}>
                <Text
                  color={
                    state === 'wait'
                      ? t.faint
                      : state === 'run'
                        ? t.a20
                        : t.text
                  }
                >
                  <Text color={t.faint}>v2/</Text>
                  {r.name}
                </Text>
              </Box>
              <DotBar value={v} width={barW} live={state === 'run'} ms={ms} />
              <Box width={6} justifyContent="flex-end">
                <Text
                  color={
                    state === 'wait' ? t.faint : state === 'run' ? t.a30 : t.sub
                  }
                >{`${Math.round(v * 100)}%`}</Text>
              </Box>
              <Box width={4} />
              <Text color={state === 'done' ? t.muted : t.faint}>
                {state === 'done'
                  ? r.note
                  : state === 'run'
                    ? 'running'
                    : 'queued'}
              </Text>
            </Box>
            {i < RUN_PLAN.length - 1 && <Gap />}
          </Box>
        )
      })}
      <Gap n={2} />
      <Box width={W}>
        <Box width={4} />
        <Text color={t.muted}>
          <Text color={t.text}>{Math.round(pct * 129)}</Text> of 129 files
          <Text color={t.rule}>{'   ·   '}</Text>
          <Text color={t.text}>
            {Math.round(
              RUN_PLAN.reduce(
                (sum, r, i) =>
                  sum +
                  TRANSFORMS[i].changes *
                    clamp((ms - r.from) / (r.to - r.from)),
                0,
              ),
            )}
          </Text>{' '}
          of 478 edits
          <Text color={t.rule}>{'   ·   '}</Text>
          {(Math.min(ms, RUN_DONE) / 1000).toFixed(1)}s
        </Text>
      </Box>
      <Gap n={2} />
      <Panel title="Live" aside="newest last">
        {Array.from({ length: 6 }, (_, i) => {
          const item = feed[i - (6 - feed.length)]
          if (!item) return <Box key={i} height={1} />
          const age = feed.length - 1 - (i - (6 - feed.length)) // 0 = newest
          const fresh = clamp(1 - (ms - item.at) / 300) // newest line lands hot, then cools
          const fade = 1 - age * 0.15
          const [file, from, to] = item.e
          return (
            <Box key={item.at}>
              <Box width={4}>
                <Text color={mix(t.bg, age === 0 ? t.a60 : t.a90, fade)}>
                  {age === 0 ? '›' : '·'}
                </Text>
              </Box>
              <Box width={34} flexShrink={0}>
                <Text color={mix(t.bg, t.muted, fade)} wrap="truncate-start">
                  {file}
                </Text>
              </Box>
              <Box width={36} flexShrink={0}>
                <Text color={mix(t.bg, t.faint, fade)} wrap="truncate-end">
                  {from}
                </Text>
              </Box>
              <Box width={4} flexShrink={0}>
                <Text color={mix(t.bg, t.a90, fade)}>→</Text>
              </Box>
              <Box flexGrow={1}>
                <Text
                  color={mix(mix(t.bg, t.a40, fade), t.hot, fresh)}
                  wrap="truncate-end"
                >
                  {to}
                </Text>
              </Box>
            </Box>
          )
        })}
      </Panel>
      <Gap />
      <Keys
        items={[
          {
            k: 'ctrl+c',
            label: 'stop safely: each file is written whole or not at all',
          },
        ]}
      />
    </Box>
  )
}

// --- Summary ---------------------------------------------------------------
function Summary({ ms }: { ms: number }) {
  const total = 478
  const head = clamp(ms / 350)
  const barK = easeOut((ms - 250) / 800)
  const count = (v: number) => String(Math.round(v * barK))
  const todos = [
    ['Menu.Trigger needs asChild', 9, 'guide §6'],
    ['<Text as={…}> with a dynamic tag', 6, 'guide §4'],
    ['Removed API: useAvatarContext, bgStyle', 4, 'guide §5'],
    ['Import name clash with your own Table', 2, 'guide §5'],
    ['Accordion.ItemGroup needs a value', 2, 'guide §7'],
  ] as const
  const steps = [
    ['pnpm add @cerberus-design/react@2 && pnpm add -D @pandacss/dev@2', true],
    ['pnpm panda codegen --clean', true],
    ['Add the styled-system path alias to tsconfig.json', false, 'guide §3'],
    ['Run your formatter, then tsc --noEmit', false],
  ] as const
  const BAR = W - 4
  const D_AT = 1000,
    N_AT = 1700
  const flash = clamp(1 - (ms - (N_AT + 450)) / 700) * (ms > N_AT + 450 ? 1 : 0)
  return (
    <Box flexDirection="column">
      <Header right="./src" />
      <Gap n={2} />
      <Text>
        <Text color={mix(t.hot, t.a60, clamp(ms / 600))}>{'✓   '}</Text>
        <Text color={mix(t.bg, t.a20, head)} bold>
          Migrated to Cerberus v2.1
        </Text>
        <Text color={mix(t.bg, t.muted, clamp((ms - 200) / 400))}>
          {'      129 files  ·  478 edits  ·  2.4s  ·  no errors'}
        </Text>
      </Text>
      <Gap n={2} />
      <Box paddingLeft={4} flexDirection="column">
        <Text>
          {(() => {
            const widths = TRANSFORMS.map((tr) =>
              Math.max(1, Math.round((tr.changes / total) * BAR)),
            )
            // The last segment takes the rounding remainder so the bar is exactly BAR wide
            const segs = widths.map((w, i) => ({
              full:
                i === widths.length - 1
                  ? BAR - widths.slice(0, -1).reduce((a, b) => a + b, 0)
                  : w,
              c: SHADES[i],
            }))
            const lit = Math.round(BAR * barK)
            return segs.map((s, i) => {
              const start = segs.slice(0, i).reduce((sum, x) => sum + x.full, 0)
              const n = Math.max(0, Math.min(s.full, lit - start))
              return (
                <Text key={i}>
                  <Text color={s.c}>{'⠶'.repeat(n)}</Text>
                  <Text color={t.rule}>{'⠒'.repeat(s.full - n)}</Text>
                </Text>
              )
            })
          })()}
        </Text>
        <Gap />
        <Box gap={5}>
          {TRANSFORMS.map((tr, i) => (
            <Text key={tr.name}>
              <Text color={SHADES[i]}>● </Text>
              <Text color={t.sub}>{tr.name}</Text>
              <Text color={t.muted}>{'  ' + count(tr.changes)}</Text>
            </Text>
          ))}
        </Box>
      </Box>
      <Gap n={2} />
      <Panel
        title="Needs a decision"
        aside={`${count(23)} TODOs`}
        ms={ms}
        at={D_AT}
      >
        {todos.map(([label, c, anchor], i) => (
          <Reveal key={label} ms={ms} at={D_AT + 250 + i * 90}>
            <Box>
              <Box width={4}>
                <Text color={t.a50}>{String(c).padStart(2)}</Text>
              </Box>
              <Box flexGrow={1}>
                <Text color={t.text}>{label}</Text>
              </Box>
              <Box width={10} justifyContent="flex-end">
                <Text color={t.faint}>{anchor}</Text>
              </Box>
            </Box>
          </Reveal>
        ))}
        <Gap />
        <Reveal ms={ms} at={D_AT + 750}>
          <Box>
            <Box width={4} />
            <Text color={t.muted}>
              Search for <Text color={t.a40}>TODO(cerberus-v2)</Text>. Each
              comment links to its section of the migration guide.
            </Text>
          </Box>
        </Reveal>
      </Panel>
      <Gap />
      <Panel title="Next steps" cta ms={ms} at={N_AT} flash={flash}>
        {steps.map(([s, cmd, note], i) => (
          <Reveal
            key={s}
            ms={ms}
            at={N_AT + 250 + i * 100}
            h={i < steps.length - 1 ? 2 : 1}
          >
            <Box>
              <Box width={4}>
                <Text color={t.a60} bold>
                  {i + 1}
                </Text>
              </Box>
              {cmd ? (
                <Text>
                  <Text color={t.faint}>$ </Text>
                  <Text color={t.a20}>{s}</Text>
                </Text>
              ) : (
                <Text>
                  <Text color={t.sub}>{s}</Text>
                  {note && <Text color={t.faint}>{'   ' + note}</Text>}
                </Text>
              )}
            </Box>
            {i < steps.length - 1 && <Gap />}
          </Reveal>
        ))}
      </Panel>
      <Gap />
      <Reveal ms={ms} at={N_AT + 700}>
        <Keys
          items={[
            { k: 'c', label: 'copy commands', primary: true },
            { k: 'r', label: 'open report' },
            { k: 'g', label: 'open guide' },
            { k: 'q', label: 'done' },
          ]}
        />
      </Reveal>
      <Gap />
      <Reveal ms={ms} at={N_AT + 800} h={2}>
        <Text color={t.faint}>
          Report saved to <Text color={t.sub}>cerberus-v2-report.json</Text>
        </Text>
        <Text color={t.faint}>
          Hand it to an agent to work through the decisions.
        </Text>
      </Reveal>
    </Box>
  )
}

// --- App -----------------------------------------------------------------
function App({
  fixed,
  screen: fixedScreen,
}: {
  fixed?: number
  screen?: Screen
}) {
  const ms = useClock(fixed)
  const { exit } = useApp()
  const [screen, setScreen] = useState<Screen>(fixedScreen ?? START)
  const [since, setSince] = useState(0)
  const [cursor, setCursor] = useState(0)
  const [on, setOn] = useState([true, true, true, true])
  const local = ms - since
  // The run hands over to the summary 700ms after it finishes
  const HANDOFF = RUN_DONE + 700
  const view: Screen =
    fixed === undefined && screen === 'run' && local > HANDOFF
      ? 'summary'
      : screen
  const viewMs = view !== screen ? local - HANDOFF : local
  const { isRawModeSupported } = useStdin()
  useInput(
    (input, key) => {
      if (input === 'q' || key.escape) return exit()
      if (screen === 'select') {
        if (key.upArrow) setCursor((c) => (c + 3) % 4)
        if (key.downArrow) setCursor((c) => (c + 1) % 4)
        if (input === ' ')
          setOn((o) => o.map((v, i) => (i === cursor ? !v : v)))
        if (key.return) {
          setScreen('run')
          setSince(ms)
        }
      } else if (view === 'summary' && key.return) exit()
    },
    { isActive: fixed === undefined && isRawModeSupported },
  )

  return (
    <Box
      flexDirection="column"
      paddingLeft={PAD}
      paddingTop={1}
      paddingBottom={1}
      width={COLS}
    >
      {view === 'select' && <Select ms={ms} cursor={cursor} on={on} />}
      {view === 'run' && <Run ms={viewMs} />}
      {view === 'summary' && <Summary ms={viewMs} />}
    </Box>
  )
}

// --- Entry -----------------------------------------------------------------
// Off-screen render at an exact width (a pipe would otherwise lay out at 80 columns)
async function frame(ms: number, scr: Screen) {
  let last = ''
  const stream: any = {
    columns: COLS,
    rows: 500,
    isTTY: false,
    write: (s: string) => (s.trim() && (last = s), true),
    on() {},
    off() {},
    removeListener() {},
  }
  const app = render(<App fixed={ms} screen={scr} />, {
    stdout: stream,
    debug: true,
    patchConsole: false,
    exitOnCtrlC: false,
  })
  await new Promise((r) => setTimeout(r, 5)) // Ink commits asynchronously
  app.unmount()
  return last
}
if (FRAMES) {
  const [scr, from, to, step] = FRAMES.split(':')
  const out: string[] = []
  for (let ms = +from; ms <= +to; ms += +step)
    out.push(await frame(ms, scr as Screen))
  process.stdout.write(out.join('\f'))
} else if (STATIC) {
  process.stdout.write((await frame(Number(arg('t') ?? 60000), START)) + '\n')
} else {
  render(<App />, { exitOnCtrlC: true })
}
