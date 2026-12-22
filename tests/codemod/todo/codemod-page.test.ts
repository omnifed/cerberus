/**
 * The codemod docs page quotes the CLI: its `--help` block is `usage()`, its
 * sample report has the report's fields, and its links into the migration
 * guide resolve. Change the CLI and this fails until the page follows.
 */
import {
  AGENT_DOCS,
  DEFAULT_REPORT,
  REPORT_VERSION,
  RULES,
  SKIPPED_DIRECTORIES,
  TRANSFORMS,
  TRANSFORM_GROUPS,
  buildReport,
  nextSteps,
  transformSource,
  usage,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const DOCS = path.resolve(import.meta.dir, '../../../docs/content/docs')
const PAGE = readFileSync(path.join(DOCS, 'get-started/codemod.mdx'), 'utf8')
const GUIDE = readFileSync(
  path.join(DOCS, 'get-started/migrating-to-v2.mdx'),
  'utf8',
)

/** The fenced block whose info string contains `marker`. */
function block(marker: string): string {
  const match = new RegExp(
    `\`\`\`[^\\n]*${marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\n]*\\n([\\s\\S]*?)\\n\`\`\``,
  ).exec(PAGE)
  if (!match) throw new Error(`No code block for ${marker}`)
  return match[1]
}

const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replaceAll(' ', '-')

describe('codemod docs page', () => {
  test('quotes --help exactly', () => {
    expect(block('--help')).toBe(usage())
  })

  test('names every transform', () => {
    for (const name of TRANSFORMS.keys()) {
      expect(PAGE).toContain(`### \`${name}\``)
    }
  })

  test('the sample report has every report field', () => {
    const sample = JSON.parse(block(DEFAULT_REPORT))
    const real = buildReport(
      { scanned: 0, changed: [], edits: [], flags: [], errors: [], counts: {} },
      { target: 'v2', transforms: [], dryRun: false, paths: ['.'] },
      '0.0.0',
    )
    expect(Object.keys(sample)).toEqual(Object.keys(real))
    expect(sample.reportVersion).toBe(REPORT_VERSION)
    expect(Object.keys(sample.summary)).toEqual(Object.keys(real.summary))
    expect(Object.keys(sample.files[0]).sort()).toEqual(
      ['changed', 'edits', 'file', 'flags', 'transforms'].sort(),
    )
    // A real flag, from a run
    const { flags } = transformSource(
      "import { useAvatarContext } from '@cerberus-design/react'\n",
      { file: 'src/a.tsx', transforms: TRANSFORM_GROUPS.v2 },
    )
    expect(Object.keys(sample.flags[0])).toEqual(Object.keys(flags[0]))
    expect(Object.keys(RULES)).toContain(sample.flags[0].rule)
    expect(sample.flags[0].comment).toEndWith(` [${sample.flags[0].rule}]`)
  })

  test('lists every rule id, as RULES has it', () => {
    // Cells, since the formatter pads the columns
    const rows = PAGE.split('\n')
      .filter((line) => /^\| `[a-z][a-z0-9-]*` +\| `v2\//.test(line))
      .map((line) =>
        line
          .slice(1, -1)
          .split(/(?<!\\)\|/)
          .map((cell) => cell.trim()),
      )
    expect(rows).toEqual(
      Object.entries(RULES).map(([id, rule]) => [
        `\`${id}\``,
        `\`${rule.transform}\``,
        rule.summary.replaceAll('|', '\\|'),
      ]),
    )
  })

  test('lists every next step id and the default report file', () => {
    const ids = new Set([
      ...nextSteps({ dryRun: true }).map((step) => step.id),
      ...nextSteps({ dryRun: false, unscanned: 1 }).map((step) => step.id),
    ])
    for (const id of ids) expect(PAGE).toContain(`\`${id}\``)
    expect(PAGE).toContain(`./${DEFAULT_REPORT}`)
  })

  test('has the section the agent step links to', () => {
    const anchor = AGENT_DOCS.split('#')[1]
    expect(AGENT_DOCS).toStartWith(
      'https://cerberus.digitalu.design/docs/get-started/codemod#',
    )
    const ids = [...PAGE.matchAll(/^#{2,6} (.+)$/gm)].map(([, t]) => slug(t))
    expect(ids).toContain(anchor)
  })

  test('lists every skipped folder', () => {
    for (const dir of SKIPPED_DIRECTORIES) expect(PAGE).toContain(`\`${dir}\``)
  })

  test('links only to guide headings that exist', () => {
    const ids = new Set(
      [...GUIDE.matchAll(/^#{2,6} (.+)$/gm)].map(([, title]) => slug(title)),
    )
    const anchors = [
      ...PAGE.matchAll(/\/docs\/get-started\/migrating-to-v2#([\w-]+)/g),
    ].map(([, anchor]) => anchor)
    expect(anchors.length).toBeGreaterThan(0)
    expect(anchors.filter((anchor) => !ids.has(anchor))).toEqual([])
  })

  test('the guide checklist starts with the codemod', () => {
    expect(GUIDE).toMatch(
      /^0\. \[Run the codemod\]\(\/docs\/get-started\/codemod\)/m,
    )
  })
})
