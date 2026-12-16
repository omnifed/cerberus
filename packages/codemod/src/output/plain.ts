/**
 * Plain output: no color, no animation. Used for `--plain`, `CI`, `NO_COLOR`
 * and when stdout isn't a terminal.
 */
import { createTwoFilesPatch } from 'diff'
import type { CliOptions } from '../args'
import { GUIDE_URL } from '../guide'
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
  const verb = options.dryRun ? 'would change' : 'changed'
  lines.push(
    `Scanned ${plural(result.scanned, 'file')}, ${verb} ${plural(result.changed.length, 'file')}.`,
    '',
  )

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
        `    ${flag.url}`,
      )
    }
  }

  if (result.errors.length) {
    lines.push('', `Could not transform (${result.errors.length}):`)
    for (const error of result.errors) {
      lines.push(`  ${error.file} (${error.transform}): ${error.message}`)
    }
  }

  lines.push(
    '',
    'Next steps:',
    options.dryRun
      ? '  Run again without --dry-run to write the changes.'
      : '  Run your formatter: the codemod keeps your formatting but does not format.',
    '  Upgrade the packages: npm install @cerberus-design/react@^2 && npm install -D @pandacss/dev@^2',
    '  Regenerate styled-system: npx panda codegen --clean',
    '  Run tsc, then work through "Needs a decision" and §6 Changed behavior.',
    `  Guide: ${GUIDE_URL}`,
  )
  return lines.join('\n')
}
