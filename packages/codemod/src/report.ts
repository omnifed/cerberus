/**
 * The JSON report written by `--report <file>`, for CI and for the agent skill
 * that works through the TODO comments.
 *
 * `reportVersion` changes only when a field is removed or changes meaning;
 * new fields can appear in the same version.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { CliOptions } from './args'
import { GUIDE_URL } from './guide'
import { nextSteps, rewrittenPaths, type NextStep } from './next-steps'
import type { RootSpot } from './guided/roots'
import type { FileError, RunResult, TransformCount } from './run'
import type { Edit, Flag } from './types'

export const REPORT_VERSION = 1

export interface ReportFile {
  /** Relative to the working directory, with `/` separators. */
  file: string
  /** Whether the run changed it (or would have, with `dryRun`). */
  changed: boolean
  /** The transforms that changed it, in run order. */
  transforms: string[]
  edits: number
  flags: number
}

export interface CodemodReport {
  reportVersion: typeof REPORT_VERSION
  codemod: { name: '@cerberus-design/codemod'; version: string }
  /** What was run: `v2` or `v2/imports`. */
  target: string
  /** The transforms that ran, in order. */
  transforms: string[]
  /** As given on the command line. */
  paths: string[]
  /** Nothing was written. Flag lines are in the files as they would be. */
  dryRun: boolean
  /**
   * Whether the changed files were written: `false` in a dry run, and when
   * a file couldn't be written (then nothing was, and `errors` says why).
   */
  written: boolean
  guide: string
  /**
   * `errors` when a file could not be transformed (exit code 1), `flags` when
   * TODO comments need a person or a part will throw (`rootless`), else
   * `clean`.
   */
  status: 'clean' | 'flags' | 'errors'
  summary: {
    scanned: number
    changed: number
    edits: number
    flags: number
    errors: number
  }
  /** Per transform, in run order. */
  counts: Record<string, TransformCount>
  /** Every file changed or flagged, by path. */
  files: ReportFile[]
  /**
   * Every TODO comment in the scanned files that a transform of this run
   * owns, including ones left by an earlier run. `line` is the flagged code,
   * under its comment; `comment` is the comment's exact text.
   */
  flags: Flag[]
  /** Lines are in the files as they were before the run. */
  edits: Edit[]
  errors: FileError[]
  /** MDX files that import Cerberus. The codemod doesn't read MDX. */
  unscanned: string[]
  /**
   * Parts with no root around them (guide §6). A `crash` throws when it
   * renders; a `look` might, and the codemod can't tell.
   */
  rootless: RootSpot[]
  /** The guide steps the codemod leaves to a person. */
  nextSteps: NextStep[]
}

export function buildReport(
  result: RunResult,
  options: Pick<CliOptions, 'target' | 'transforms' | 'dryRun' | 'paths'>,
  version: string,
): CodemodReport {
  const files = new Map<string, ReportFile>()
  const entry = (file: string) => {
    let found = files.get(file)
    if (!found) {
      found = { file, changed: false, transforms: [], edits: 0, flags: 0 }
      files.set(file, found)
    }
    return found
  }
  for (const { file, transforms } of result.changed) {
    Object.assign(entry(file), { changed: true, transforms })
  }
  for (const edit of result.edits) entry(edit.file).edits++
  for (const flag of result.flags) entry(flag.file).flags++

  return {
    reportVersion: REPORT_VERSION,
    codemod: { name: '@cerberus-design/codemod', version },
    target: options.target,
    transforms: options.transforms.map((t) => t.name),
    paths: options.paths,
    dryRun: options.dryRun,
    written: !options.dryRun && !result.unwritten,
    guide: GUIDE_URL,
    status: result.errors.length
      ? 'errors'
      : result.flags.length ||
          result.rootless?.some((spot) => spot.verdict === 'crash')
        ? 'flags'
        : 'clean',
    summary: {
      scanned: result.scanned,
      changed: result.changed.length,
      edits: result.edits.length,
      flags: result.flags.length,
      errors: result.errors.length,
    },
    counts: result.counts,
    files: [...files.values()].sort((a, b) =>
      a.file < b.file ? -1 : a.file > b.file ? 1 : 0,
    ),
    flags: result.flags,
    edits: result.edits,
    errors: result.errors,
    unscanned: result.unscanned ?? [],
    rootless: result.rootless ?? [],
    nextSteps: nextSteps({
      dryRun: options.dryRun,
      unscanned: result.unscanned?.length,
      paths: rewrittenPaths(result.edits),
      project: result.project,
      version,
      edits: result.edits.length,
      written: !result.unwritten,
    }),
  }
}

/** Where the interactive mode writes the report when `--report` isn't given. */
export const DEFAULT_REPORT = 'cerberus-v2-report.json'

/**
 * Write a report as JSON, creating its folder. Returns its path relative to
 * `cwd` (absolute when it is outside).
 */
export function writeReport(
  cwd: string,
  file: string,
  report: CodemodReport,
): string {
  const absolute = path.resolve(cwd, file)
  mkdirSync(path.dirname(absolute), { recursive: true })
  writeFileSync(absolute, `${JSON.stringify(report, null, 2)}\n`)
  const relative = path.relative(cwd, absolute)
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative)
    ? relative
    : absolute
}
