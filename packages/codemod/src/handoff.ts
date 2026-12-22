/**
 * What the summary hands to an agent and what it leaves to a person: the
 * flags split by what the migration skill does with each rule (`RULES`'
 * `agent`), and the "Only you" list. The plain summary and the interactive
 * summary both read it.
 */
import { guideSection } from './guide'
import { RULES, type RuleAgent } from './rules'
import type { FileError } from './run'
import type { Flag } from './types'

export interface AskGroup {
  rule: string
  count: number
  /** The rule's summary, without Markdown. */
  summary: string
  /** `§7` */
  section: string
}

export interface Handoff {
  /** Flags the agent fixes on its own. */
  fixes: number
  /** Flags it fixes, then lists for a visual check. */
  checks: number
  /** Flags that need a person's choice, by rule, most first. */
  asks: AskGroup[]
}

/** Inline code and emphasis out of a Markdown summary. */
export function plainText(markdown: string): string {
  return markdown.replace(/[`*]/g, '')
}

/**
 * The default for a rule: retired and unknown ids (old TODOs) are fixes,
 * since the comment is all that's left of them.
 */
export function ruleAgent(rule: string): RuleAgent {
  return rule in RULES ? RULES[rule as keyof typeof RULES].agent : 'fix'
}

export function handoff(flags: readonly Flag[]): Handoff {
  const asks = new Map<string, AskGroup>()
  let fixes = 0
  let checks = 0
  for (const flag of flags) {
    const agent = ruleAgent(flag.rule)
    if (agent === 'fix') fixes++
    else if (agent === 'check') checks++
    else {
      const group = asks.get(flag.rule)
      if (group) group.count++
      else {
        asks.set(flag.rule, {
          rule: flag.rule,
          count: 1,
          summary: plainText(RULES[flag.rule as keyof typeof RULES].summary),
          section: guideSection(flag.url),
        })
      }
    }
  }
  return {
    fixes,
    checks,
    asks: [...asks.values()].sort((a, b) => b.count - a.count),
  }
}

/** One line of the "Only you" list. */
export interface PersonItem {
  /** A count to show before the text, when there is one. */
  count?: number
  text: string
  /** `§7`, or a short label. */
  section?: string
}

/**
 * What only a person can do, shortest list first: the choices the agent will
 * ask about, files the codemod couldn't read, approving the install, and the
 * visual checks the agent lists at the end.
 */
export function personItems(options: {
  flags: readonly Flag[]
  errors: readonly FileError[]
  /** Whether the next steps include the install. */
  install: boolean
}): PersonItem[] {
  const { asks, checks } = handoff(options.flags)
  const items: PersonItem[] = asks.map((group) => ({
    count: group.count,
    text: `Choose: ${group.summary}`,
    section: group.section,
  }))
  if (options.errors.length) {
    items.push({
      count: options.errors.length,
      text: "Files the codemod couldn't transform: the agent fixes what it can and tells you the rest",
    })
  }
  if (options.install) {
    items.push({
      text: 'Approve the package install and any registry or build settings it needs',
      section: '§1',
    })
  }
  items.push({
    ...(checks ? { count: checks } : {}),
    text: checks
      ? 'Check by eye: spots whose layout moved, plus the §6 changes the agent lists'
      : 'Check by eye: the §6 changes the agent lists',
    section: '§6',
  })
  return items
}
