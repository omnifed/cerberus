/**
 * What the screens draw. The app fills these in as the scan and the run go;
 * a screen is a pure function of its model, the window and the time.
 */
import type { GitHead } from '../git'
import type { CerberusPackage } from '../preflight'
import type { RunResult } from '../run'
import type { SkillWrite } from '../skill'
import type { Edit, Transform } from '../types'
import type { Outlook } from './guided/cards'

export interface Frame {
  cols: number
  rows: number
  /** Milliseconds since the screen appeared. */
  ms: number
}

export interface Preflight {
  git: {
    repository: boolean
    head: GitHead | null
    /** Uncommitted changes (`git status --porcelain` lines). */
    changes: number
  }
  cerberus: CerberusPackage | null
  /** Files found to scan. */
  files: number
  dryRun: boolean
  force: boolean
}

/** The dry run behind the checklist's counts. */
export type Scan =
  | { done: false; progress: number }
  | {
      done: true
      result: RunResult
      /** Files that import Cerberus React. */
      cerberusFiles: number
      /** How long the scan took. */
      ms: number
      /** When it finished, on the select screen's clock. */
      at: number
    }

export interface Versions {
  /** The codemod's version: `2.1.0`. */
  codemod: string
  /** The Cerberus version migrated to: `v2.1`. */
  target: string
}

export interface SelectModel {
  versions: Versions
  preflight: Preflight
  /** `undefined` when the run skips the checklist (`--yes`, `--transforms`). */
  scan?: Scan
  /** Every transform of the group, in run order. */
  transforms: Transform[]
  selected: boolean[]
  cursor: number
  /** Whether the checklist takes keys. */
  prompt: boolean
  /** When a key was last pressed too early, during the scan (screen clock). */
  nudge?: number
  seed: number
  snarls: number[]
}

/** One progress bar of the run. */
export interface RunBar {
  transform: Transform
  /** The files the transform reads. */
  total: number
  /** When it started, on the run screen's clock. */
  start?: number
  /** The least time its bar takes to fill on screen. */
  minMs: number
  /** `[at, done]`, as files finish. */
  samples: Array<[at: number, done: number]>
}

export interface RunFeedItem {
  edit: Edit
  /** Which bar it belongs to. */
  bar: number
  /** When it happened, on the run screen's clock. */
  at: number
  /** How far its bar was once the file was done (0–1). */
  progress: number
}

export interface RunModel {
  versions: Versions
  paths: string[]
  dryRun: boolean
  /** Files scanned. */
  files: number
  bars: RunBar[]
  feed: RunFeedItem[]
  /** Edits the scan predicted for these transforms, when there was a scan. */
  predictedEdits?: number
  /** ctrl+c: the run stops after the current file. */
  stopping: boolean
  /** The run stopped before writing. */
  stopped: boolean
}

export interface SummaryModel {
  versions: Versions
  paths: string[]
  dryRun: boolean
  transforms: Transform[]
  result: RunResult
  /** How long the run took, in ms. */
  runMs: number
  /** Where the report was written, relative to the working directory. */
  report: { file: string } | { error: string }
  /** A short note after a key press: `Copied 3 commands`. */
  notice?: { text: string; at: number }
  /** The migration skill, once `--skill` wrote it, or why it couldn't. */
  skill?: SkillWrite | { error: string }
  /** Claude Code, when it's installed; null: any agent, with a prompt. */
  agent?: string | null
  /** What's left in the files, by who settles it. */
  outlook?: Outlook
  /** The way to finish that is highlighted: 0 the agent, 1 by hand. */
  cursor?: 0 | 1
  /** When it last moved, on the summary's clock. */
  movedAt?: number
}

export interface DiffModel {
  /** The Cerberus version migrated to: `v2.1`. */
  target: string
  title: string
  /** The unified diff, line by line. */
  lines: string[]
  /** The first line shown. */
  scroll: number
}
