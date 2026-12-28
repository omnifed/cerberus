/**
 * Agents read the pages as Markdown, where a stepper, a search or a tab is no
 * use. Everything in them has to be in the text.
 */
import { RULES } from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { WAYS_TO_FINISH } from '../../../docs/data/migration/parts'
import { MIGRATION_STEPS } from '../../../docs/data/migration/steps'
import { TOUR_STEPS } from '../../../docs/data/migration/tour'
import { migrationMarkdown } from '../../../docs/utils/migration-markdown'
import { CODEMOD_PAGE, GUIDE } from './pages'

const guide = migrationMarkdown(GUIDE)
const codemod = migrationMarkdown(CODEMOD_PAGE)

/** Every widget's text, on one line so wrapping doesn't matter. */
const flat = (text: string) => text.replace(/\s+/g, ' ')

const titles = (mdx: string, tag: string, name: string) =>
  [...mdx.matchAll(new RegExp(`^<${tag} .*?${name}=(["'])(.*?)\\1`, 'gm'))].map(
    (match) => match[2],
  )

describe('the pages as Markdown', () => {
  test('no widget is left as a tag', () => {
    // `NoteAdmonition` is the whole site's, and `processMdx` writes it out
    const tags =
      /<FeatureBadge|^<\/?(Details|Component|Migration|StepDone|Ways|Codemod|Todo|Behavior|Error|Warning|NoteCallout|By|Kbd|a )\w*/gm
    expect(guide.match(tags)).toBeNull()
    // The rules quote other components, so look for the page's own
    expect(codemod.match(tags)).toBeNull()
  })

  test('says what needs a later release, under its heading', () => {
    const needs = '_Needs Cerberus 2.1.0 or newer._'
    for (const heading of [
      '## Run the codemod',
      '### Finish with an agent',
      '#### The secondaryAction palette',
      '### Notification',
      '### Tag',
    ])
      expect(guide).toContain(`\n${heading}\n\n${needs}\n\n`)
    expect(guide).toContain('\n### Text\n\nDeprecated.')
  })

  test('keeps what each step says', () => {
    for (const step of MIGRATION_STEPS) {
      for (const text of [step.title, step.lede, ...step.codemod, ...step.you])
        expect(guide).toContain(text)
    }
  })

  test('keeps every collapsed section, component and error', () => {
    for (const [mdx, text] of [
      [GUIDE, guide],
      [CODEMOD_PAGE, codemod],
    ]) {
      for (const title of titles(mdx, 'Details', 'title'))
        expect(text).toContain(`#### ${title}`)
    }
    const components = titles(GUIDE, 'ComponentChange', 'name')
    expect(components.length).toBeGreaterThan(30)
    for (const name of components) expect(guide).toContain(`### ${name}\n`)
    for (const title of titles(GUIDE, 'ErrorFix', 'title'))
      expect(guide).toContain(`**${title}**`)
  })

  test('keeps the text around the widgets', () => {
    const lines = (mdx: string) =>
      mdx
        .replace(/```[\s\S]*?```/g, '')
        .split('\n')
        .filter((line) => /^\s*(?:[-*] |\d+\. |\| )?[A-Z`]/.test(line))
        .filter((line) => !line.includes('<Kbd>'))
    for (const line of lines(GUIDE)) expect(guide).toContain(line.trim())
    for (const line of lines(CODEMOD_PAGE))
      expect(codemod).toContain(line.trim())
  })

  test('keeps the tour, both ways to finish and every rule', () => {
    for (const step of TOUR_STEPS)
      expect(flat(codemod)).toContain(flat(`${step.text} ${step.note}`))
    for (const way of WAYS_TO_FINISH) {
      expect(guide).toContain(way.steps.join(' '))
      expect(codemod).toContain(way.steps.join(' '))
    }
    for (const id of Object.keys(RULES)) expect(codemod).toContain(`\`${id}\``)
  })

  test('shows a changed line as a diff', () => {
    expect(GUIDE).toContain('```tsx diff')
    expect(guide).not.toContain('```tsx diff')
    expect(guide).toContain('```diff')
  })
})
