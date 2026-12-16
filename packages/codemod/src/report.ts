/** The JSON report written by `--report <file>`. */
import type { CliOptions } from './args'
import { GUIDE_URL } from './guide'
import type { RunResult } from './run'

export const REPORT_VERSION = 1

export function buildReport(
  result: RunResult,
  options: Pick<CliOptions, 'target' | 'transforms' | 'dryRun' | 'paths'>,
  version: string,
) {
  return {
    reportVersion: REPORT_VERSION,
    codemod: { name: '@cerberus-design/codemod', version },
    target: options.target,
    transforms: options.transforms.map((t) => t.name),
    paths: options.paths,
    dryRun: options.dryRun,
    guide: GUIDE_URL,
    summary: {
      scanned: result.scanned,
      changed: result.changed.length,
      edits: result.edits.length,
      flags: result.flags.length,
      errors: result.errors.length,
    },
    counts: result.counts,
    files: result.changed.map(({ file, transforms }) => ({ file, transforms })),
    edits: result.edits,
    flags: result.flags,
    errors: result.errors,
  }
}
