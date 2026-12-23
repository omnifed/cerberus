/** What the guided screens draw. Each is a pure function of its model. */
import type { Choice } from '../../guided/choices'
import type { Path, Task } from '../../guided/tasks'
import type { VerifyResult } from '../../guided/session'
import type { CodeLine } from '../../guided/snippet'

export type Stage =
  | 'upgrade'
  | 'agent'
  | 'fix'
  | 'choose'
  | 'types'
  | 'behavior'
  | 'verify'

/** The steps of each path, as the stepper names them. */
export const STAGES: Record<Path, Array<[stage: Stage, label: string]>> = {
  agent: [
    ['upgrade', 'Upgrade'],
    ['agent', 'Claude'],
    ['choose', 'Choose'],
    ['verify', 'Verify'],
  ],
  hand: [
    ['upgrade', 'Upgrade'],
    ['fix', 'Fix'],
    ['choose', 'Choose'],
    ['types', 'Types'],
    ['behavior', 'Behavior'],
    ['verify', 'Verify'],
  ],
}

/** What every guided screen shows around its content. */
export interface Shell {
  /** The Cerberus version migrated to: `v2.1`. */
  target: string
  /** The app: `apps/admin`. */
  app: string
  path: Path
  stage: Stage
  /** What the last key did. */
  notice?: { text: string; at: number; tone?: 'done' | 'warn' }
  canUndo: boolean
}

export interface TasksModel {
  tasks: Task[]
  /** When each task started and ended, on the screen's clock. */
  times: Record<string, { start?: number; end?: number }>
  /** The last lines the commands printed. */
  log: string[]
  /** What failed, when a person has to act: the install. */
  failed?: { title: string; detail: string; log?: string }
  stopping?: boolean
}

/** One card: a TODO, a type error or a part that will throw. */
export interface CardModel {
  /** 1-based. */
  index: number
  total: number
  /** The panel's title: `Suggested fix`, `Needs your edit`, `Type error`. */
  kind: string
  title: string
  where: string
  code: CodeLine[]
  /** What the fix does, what to write, or what to look at. */
  note?: string
  /** Enter's action. */
  action: { label: string; ready: boolean }
  /** Whether `u`, `s`… apply here. */
  extra?: 'todo' | 'type' | 'crash'
  /** When this card appeared, on the screen's clock. */
  at: number
  /** The file is being checked after a save. */
  checking?: boolean
}

export interface ChoiceModel {
  choice: Choice
  /** 1-based. */
  index: number
  total: number
  /** The highlighted row; the last one is Skip. */
  cursor: number
  /** When the cursor last moved, on the screen's clock. */
  movedAt: number
  at: number
  /** The list of places is open. */
  places: boolean
}

export interface LookGroup {
  title: string
  text: string
  places: string[]
}

export interface BehaviorModel {
  groups: LookGroup[]
  cursor: number
}

/** Whether the window has room for the scene that ends a clean migration. */
export const celebrates = ({ cols, rows }: { cols: number; rows: number }) =>
  cols >= 72 && rows >= 23

export interface DoneModel {
  result: VerifyResult
  groups: LookGroup[]
  /** Spots a person or an agent settled, and those the codemod did. */
  settled: number
  automatic: number
  /** Whether Claude Code can be handed the rest. */
  agent: boolean
}
