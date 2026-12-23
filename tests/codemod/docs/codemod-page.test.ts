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
import rules from '../../../docs/data/migration/rules.json'
import { CODEMOD_PAGE as PAGE, GUIDE, ids } from './pages'

/** The fenced block whose info string contains `marker`. */
function block(marker: string): string {
  const match = new RegExp(
    `\`\`\`[^\\n]*${marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\n]*\\n([\\s\\S]*?)\\n\`\`\``,
  ).exec(PAGE)
  if (!match) throw new Error(`No code block for ${marker}`)
  return match[1]
}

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
    expect(PAGE).toContain('\n<TodoReference />\n')
    expect(
      rules.map(({ id, transform, summary }) => [id, transform, summary]),
    ).toEqual(
      Object.entries(RULES).map(([id, rule]) => [
        id,
        rule.transform,
        rule.summary,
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
    expect(ids(PAGE)).toContain(anchor)
  })

  test('lists every skipped folder', () => {
    for (const dir of SKIPPED_DIRECTORIES) expect(PAGE).toContain(`\`${dir}\``)
  })

  test('the guide starts with the codemod', () => {
    const codemod = GUIDE.indexOf('](/docs/get-started/codemod)')
    expect(codemod).toBeGreaterThan(0)
    expect(codemod).toBeLessThan(GUIDE.indexOf('\n### 1. '))
  })
})
