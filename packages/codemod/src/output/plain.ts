/**
 * Plain output: no color, no animation. Used for `--plain`, `CI`, `NO_COLOR`
 * and when stdout isn't a terminal.
 */
import { createTwoFilesPatch } from 'diff'
import type { CliOptions } from '../args'
import { GUIDE_URL } from '../guide'
import { personItems } from '../handoff'
import { nextSteps, rewrittenPaths, finishCommand } from '../next-steps'
import type { RunResult } from '../run'
import { AGENT_PROMPT, skillPlaces, type SkillWrite } from '../skill'

export function formatDiff(result: RunResult): string {
  return result.changed
    .map(({ file, before, after }) =>
      createTwoFilesPatch(
        `a/${file}`,
        `b/${file}`,
        before,
        after,
        undefined,
        undefined,
        { context: 3 },
      )
        .split('\n')
        // Drop the `===` separator line
        .slice(1)
        .join('\n'),
    )
    .join('\n')
}

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? '' : 's'}`

/**
 * The plain summary, agent first: what the run did, then how an agent with
 * the migration skill finishes it and the short list only a person can do,
 * then the details (TODOs, errors) and the next steps by hand.
 */
export function formatSummary(
  result: RunResult,
  options: Pick<CliOptions, 'dryRun' | 'transforms'>,
  /** The skill `--skill` wrote, or why it couldn't. */
  skill?: SkillWrite | { error: string },
): string {
  const steps = nextSteps({
    dryRun: options.dryRun,
    unscanned: result.unscanned?.length,
    paths: rewrittenPaths(result.edits),
    project: result.project,
    edits: result.edits.length,
    written: !result.unwritten,
  })
  const agent = steps.find((step) => step.id === 'agent')
  const lines: string[] = []
  const verb = options.dryRun || result.unwritten ? 'would change' : 'changed'
  lines.push(
    `Scanned ${plural(result.scanned, 'file')}, ${verb} ${plural(result.changed.length, 'file')}.`,
  )
  if (result.unwritten) {
    lines.push(
      'Nothing was written: a changed file could not be written (see below). Fix that and run again.',
    )
  }
  lines.push('')

  const width = Math.max(...options.transforms.map((t) => t.name.length))
  for (const transform of options.transforms) {
    const count = result.counts[transform.name]
    lines.push(
      `  ${transform.name.padEnd(width)}  ${plural(count.files, 'file').padEnd(9)}  ${plural(count.edits, 'edit').padEnd(9)}  ${plural(count.flags, 'flag')}`,
    )
  }

  if (agent) {
    lines.push('', 'Let your agent finish:', `  ${agent.command}`)
    if (skill && 'dirs' in skill) {
      lines.push(
        `  (The migration skill is already in ${skillPlaces(skill.dirs)}.)`,
      )
    } else if (skill) {
      lines.push(`  Could not add the skill: ${skill.error}`)
    }
    lines.push(
      `  It upgrades the packages, runs codegen, adds the migration skill and opens Claude Code with "${AGENT_PROMPT}".`,
      '  The agent does the next steps below, fixes the TODOs and type errors, checks §6, and re-runs this codemod until it reports clean.',
      '',
      'Only you (the agent walks you through each one):',
      ...personItems({
        flags: result.flags,
        errors: result.errors,
        install: false,
      }).map(
        (item) =>
          `  ${item.count === undefined ? '' : `${item.count}  `}${item.text}${item.section ? ` (guide ${item.section})` : ''}`,
      ),
    )
  } else if (options.dryRun) {
    lines.push(
      '',
      `Then let your agent finish: run again without --dry-run, then run ${finishCommand()}. It upgrades the packages and opens your agent with "${AGENT_PROMPT}".`,
    )
  }

  if (result.flags.length) {
    lines.push('', `TODO comments (${result.flags.length}):`)
    for (const flag of result.flags) {
      lines.push(
        `  ${flag.file}:${flag.line}  ${flag.message}`,
        `    ${flag.url} [${flag.rule}]`,
      )
    }
  }

  if (result.errors.length) {
    lines.push('', `Could not transform (${result.errors.length}):`)
    for (const error of result.errors) {
      lines.push(`  ${error.file} (${error.transform}): ${error.message}`)
    }
  }

  if (result.unscanned) {
    lines.push(
      '',
      `Not scanned (${result.unscanned.length}): MDX files that import Cerberus. The codemod doesn't read MDX.`,
      ...result.unscanned.map((file) => `  ${file}`),
    )
  }

  lines.push(
    '',
    agent ? 'Next steps by hand (the agent does these):' : 'Next steps:',
  )
  for (const step of steps.filter((s) => s.id !== 'agent')) {
    lines.push(`  ${step.title}`)
    // The snippet first: it's what to add before the command runs
    for (const line of step.snippet?.split('\n') ?? []) {
      lines.push(`    ${line}`)
    }
    if (step.command) lines.push(`    ${step.command}`)
  }
  lines.push('', `Guide: ${GUIDE_URL}`)
  return lines.join('\n')
}
