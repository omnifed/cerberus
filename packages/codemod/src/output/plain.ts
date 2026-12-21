/**
 * Plain output: no color, no animation. Used for `--plain`, `CI`, `NO_COLOR`
 * and when stdout isn't a terminal.
 */
import { createTwoFilesPatch } from 'diff'
import type { CliOptions } from '../args'
import { GUIDE_URL } from '../guide'
import { nextSteps, rewrittenPaths } from '../next-steps'
import type { RunResult } from '../run'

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

export function formatSummary(
  result: RunResult,
  options: Pick<CliOptions, 'dryRun' | 'transforms'>,
): string {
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

  if (result.flags.length) {
    lines.push('', `Needs a decision (${result.flags.length}):`)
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

  lines.push('', 'Next steps:')
  for (const step of nextSteps({
    dryRun: options.dryRun,
    unscanned: result.unscanned?.length,
    paths: rewrittenPaths(result.edits),
    project: result.project,
    edits: result.edits.length,
  })) {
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
