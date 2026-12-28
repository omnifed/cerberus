import rules from '../data/migration/rules.json'
import { MIGRATION_STEPS, WHO } from '../data/migration/steps'
import { TOUR_STEPS } from '../data/migration/tour'
import { DECIDES, DIAGRAMS, WAYS_TO_FINISH } from '../data/migration/parts'
import { replaceHeadingBadges } from '../lib/heading-ids'

/**
 * Writes the widgets of the migration and codemod pages as plain Markdown, so
 * an agent gets everything a person sees: every step, tab, collapsed section
 * and search result. Text inside a widget is already Markdown in the MDX.
 */
export function migrationMarkdown(mdx: string): string {
  // Code blocks can show JSX with the same names, so leave them alone
  return mdx
    .split(/(^[ \t]*```[\s\S]*?^[ \t]*```[ \t]*$)/m)
    .map((part, i) => (i % 2 ? codeBlock(part) : widgets(part)))
    .join('')
    .replace(/\n{3,}/g, '\n\n')
}

/** What a feature badge says, which holds before and after the release. */
export const needs = (since: string) => `_Needs Cerberus ${since} or newer._`

/** ` ```tsx diff ` is for the page's colors. Agents know ` ```diff `. */
const codeBlock = (block: string) =>
  block.replace(/^([ \t]*```)\w+ diff\b/, '$1diff')

function widgets(text: string): string {
  return replaceHeadingBadges(text, (since) => `\n\n${needs(since)}`)
    .replace(/^<MigrationSteps \/>$/gm, steps)
    .replace(/^<MigrationChecklist \/>$/gm, checklist)
    .replace(/^<WaysToFinish \/>$/gm, waysToFinish)
    .replace(/^<CodemodTour \/>$/gm, tour)
    .replace(/^<TodoReference \/>$/gm, todos)
    .replace(/^<BehaviorDiagram show="(\w+)" \/>$/gm, (_, name) =>
      diagram(name),
    )
    .replace(/^<StepDone step=\{(\d+)\}>$/gm, (_, n) => whoDoesStep(Number(n)))
    .replace(/^<Details (.+)>$/gm, (_, attrs) => `#### ${attr(attrs, 'title')}`)
    .replace(/^<ComponentChange (.+)>$/gm, (_, attrs) =>
      [
        `### ${attr(attrs, 'name')}`,
        ...(attrs.includes(' since=') ? [needs(attr(attrs, 'since'))] : []),
        attr(attrs, 'summary'),
      ].join('\n\n'),
    )
    .replace(/^<ErrorFix (.+)>$/gm, (_, a) => `**${attr(a, 'title')}**`)
    .replace(/^<By who="\w+">(.+)<\/By>$/gm, '$1:')
    .replace(/^<WarningCallout>\n+([\s\S]*?)\n+<\/WarningCallout>$/gm, (_, s) =>
      quote('Warning', s),
    )
    .replace(/^<NoteCallout>\n+([\s\S]*?)\n+<\/NoteCallout>$/gm, (_, s) =>
      quote('Note', s),
    )
    .replace(/<Kbd>(.+?)<\/Kbd>/g, '`$1`')
    .replace(/^<a id="[^"]+"><\/a>\n/gm, '')
    .replace(
      /^<\/?(Details|ComponentChange|ComponentFinder|ErrorFix|ErrorList|StepDone)>\n?/gm,
      '',
    )
}

function attr(attrs: string, name: string): string {
  const match = new RegExp(`${name}=(?:"([^"]*)"|'([^']*)')`).exec(attrs)
  if (!match) throw new Error(`No ${name} in ${attrs}`)
  return match[1] ?? match[2]
}

const quote = (heading: string, text: string) =>
  [`**${heading}:**`, ...text.split('\n')]
    .map((line) => `> ${line}`.trimEnd())
    .join('\n')

const steps = () =>
  MIGRATION_STEPS.map(
    (step, i) =>
      `${i + 1}. **[${step.title}](#${step.id})** (${WHO[step.who].toLowerCase()}). ${step.lede}`,
  ).join('\n')

const checklist = () =>
  MIGRATION_STEPS.map(
    (step, i) => `- [ ] ${i + 1}. [${step.title}](#${step.id})`,
  ).join('\n')

function whoDoesStep(number: number): string {
  const step = MIGRATION_STEPS[number - 1]
  return [
    `- **Who:** ${WHO[step.who]}`,
    `- **The codemod:** ${step.codemod.join(' ')}`,
    `- **Agent/you:** ${step.you.join(' ')}`,
  ].join('\n')
}

const waysToFinish = () =>
  WAYS_TO_FINISH.map(
    (way) => `- **${way.title}** (${way.tag}). ${way.steps.join(' ')}`,
  ).join('\n')

const tour = () =>
  TOUR_STEPS.map(
    (step, i) => `${i + 1}. **${step.title}.** ${step.text} ${step.note}`,
  ).join('\n')

const cell = (text: string) => text.replaceAll('|', '\\|')

const todos = () =>
  [
    '| Rule | Transform | Who decides | What it flags | What to do | Guide section |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rules.map((rule) =>
      [
        '',
        ` \`${rule.id}\` `,
        ` \`${rule.transform}\` `,
        ` ${DECIDES[rule.agent as keyof typeof DECIDES].label} `,
        ` ${cell(rule.summary)} `,
        ` ${cell(rule.message)} `,
        ` #${rule.section} `,
        '',
      ].join('|'),
    ),
    '',
    'A comment that ends in `[unknown]` is from an old canary that no transform flags again. Do what its message says.',
  ].join('\n')

function diagram(name: string): string {
  const { before, after } = DIAGRAMS[name as keyof typeof DIAGRAMS]
  return `- **${before.label}:** ${before.caption}\n- **${after.label}:** ${after.caption}`
}
