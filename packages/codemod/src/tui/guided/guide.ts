/**
 * The guided migration on screen: which stage it's in, what each key does,
 * and what to draw. It holds no React, and outlives the Ink app: that one
 * closes for an agent or a terminal editor, and opens again where it was.
 */
import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { Key } from 'ink'
import type { Choice } from '../../guided/choices'
import { editorCommand } from '../../guided/editor'
import { previewPage } from '../../guided/preview-page'
import {
  ruleTitle,
  type Session,
  type StepStage,
  type VerifyResult,
} from '../../guided/session'
import type { RootSpot } from '../../guided/roots'
import type { Site } from '../../guided/sites'
import { changeDiff, codeAround, fixDiff, siteCode } from '../../guided/snippet'
import {
  prepare,
  prepareTasks,
  verify,
  verifyTasks,
  type Path,
  type Prepared,
  type Task,
} from '../../guided/tasks'
import { typeHint, typeSummary, type TypeError } from '../../guided/typecheck'
import { GUIDE_URL, guide as guideUrl } from '../../guide'
import type { Project } from '../../packages'
import type { AgentId } from '../../skill'
import { INSTALL_LOG, plainOutput, type Runner } from '../../upgrade'
import type { Line } from '../line'
import type { Frame } from '../model'
import type { System } from '../system'
import { plural } from '../widgets'
import type { Timing } from '../app'
import { celebrationFrame } from './celebration'
import {
  celebrates,
  type CardModel,
  type DoneModel,
  type LookGroup,
  type Shell,
  type Stage,
  type TasksModel,
} from './model'
import { pathFrame } from './path-screen'
import {
  behaviorFrame,
  cardFrame,
  choiceFrame,
  doneFrame,
  tasksFrame,
} from './screens'
import { waitingFrame } from './waiting'

/** Why the app closed. The flow opens it again after an editor or an agent. */
export type GuideExit =
  | { kind: 'quit' }
  | { kind: 'done'; result: VerifyResult }
  | { kind: 'agent'; prepared?: Prepared; answers?: Choice[] }
  | { kind: 'editor'; argv: string[] }
  | { kind: 'error'; error: Error }

export interface GuideOptions {
  session: Session
  /** `apps/admin`, for the header. */
  app: string
  /** `v2.1` */
  target: string
  version: string
  /** Where to begin. Without a path, it asks. */
  path?: Path
  stage?: 'upgrade' | 'choose'
  /** Whether Claude Code is installed. */
  claude: boolean
  env: Record<string, string | undefined>
  timing: Timing
  system: System
  report?: string
  agents?: AgentId[]
  project?: Project | null
  run?: Runner
}

/** A finished task list stays this long, so its last line can be read. */
export const HOLD_MS = 900
/** How often the file of a card is looked at. */
const WATCH_MS = 400

type View =
  | 'path'
  | 'upgrade'
  | 'fix'
  | 'choose'
  | 'checking'
  | 'types'
  | 'crashes'
  | 'behavior'
  | 'verify'
  | 'done'

const STAGE_OF: Record<View, Stage> = {
  path: 'upgrade',
  upgrade: 'upgrade',
  fix: 'fix',
  choose: 'choose',
  checking: 'types',
  types: 'types',
  crashes: 'behavior',
  behavior: 'behavior',
  verify: 'verify',
  done: 'verify',
}

const TYPES_TASK: Task = {
  id: 'types',
  title: 'Type-check against v2',
  status: 'waiting',
}
const CRASHES_TASK: Task = {
  id: 'crashes',
  title: 'Follow each part up to its root',
  status: 'waiting',
}

export class Guide {
  private close?: (exit: GuideExit) => void
  /** An exit from before the app was open. */
  private pending?: GuideExit

  private view: View = 'path'
  private since = 0
  private path: Path
  private notice?: Shell['notice']
  private pathCursor: 0 | 1 = 0
  private pathMovedAt?: number
  private outlook?: ReturnType<Session['outlook']>
  private tasks: TasksModel = { tasks: [], times: {}, log: [] }
  private stop?: AbortController
  private kill?: AbortController
  private retry?: () => void

  // The cards of the stage: what's left, and where in it
  private sites: Site[] = []
  private errors: TypeError[] = []
  /** The last type check, skipped errors included: undo brings one back. */
  private checked: TypeError[] = []
  /** Parts with no root around them: they throw when they render. */
  private crashes: RootSpot[] = []
  private choices: Choice[] = []
  private cursor = 0
  private settled = 0
  private cardAt = 0
  private choiceCursor = 0
  private choiceMovedAt = 0
  private showPlaces = false
  private watched?: { file: string; mtime: number; checked: number }
  private edited = false
  private checking = false
  /** Something changed during a check: it runs once more. */
  private again?: () => void
  private card?: { key: string; model: Omit<CardModel, 'at' | 'checking'> }
  private result?: VerifyResult
  /** The list of a clean end, instead of the scene. */
  private showResults = false

  constructor(readonly options: GuideOptions) {
    const { session } = options
    this.path = options.path ?? session.state.path ?? 'hand'
    this.pathCursor = options.claude ? 0 : 1
  }

  private get session() {
    return this.options.session
  }

  private now = () => this.options.timing.now()
  private get ms() {
    return this.now() - this.since
  }

  /** Begin, once the app is open. */
  begin(): void {
    const { path: chosen, stage, session } = this.options
    if (stage === 'choose') this.toChoose()
    else if (chosen ?? session.state.path) this.upgrade()
    else this.enter('path')
  }

  private enter(view: View): void {
    this.view = view
    this.since = this.now()
    this.cursor = 0
    this.settled = 0
    this.newCard()
    if (this.notice) this.notice = { ...this.notice, at: 0 }
  }

  private newCard(): void {
    this.cardAt = this.ms
    this.choiceCursor = 0
    this.choiceMovedAt = this.ms
    this.showPlaces = false
    this.edited = false
    this.card = undefined
    this.watched = undefined
  }

  private say(text: string, tone?: 'done' | 'warn'): void {
    this.notice = { text, at: this.ms, tone }
  }

  private exit(exit: GuideExit): void {
    this.session.save()
    if (this.close) this.close(exit)
    else this.pending = exit
  }

  /** The app is open: exits close it. */
  opened(close: (exit: GuideExit) => void): void {
    this.close = close
    const { pending } = this
    this.pending = undefined
    if (pending) close(pending)
  }

  closed(): void {
    this.close = undefined
  }

  // --- The codemod's own work ----------------------------------------------

  private startTasks(tasks: Task[]) {
    this.stop = new AbortController()
    this.kill = new AbortController()
    this.tasks = { tasks, times: {}, log: [] }
    const { cwd } = this.session
    const { version, project, run } = this.options
    return {
      cwd,
      version,
      project,
      run,
      stop: this.stop.signal,
      kill: this.kill.signal,
      onTask: (task: Task) => {
        const at = this.ms
        this.tasks.tasks = this.tasks.tasks.map((t) =>
          t.id === task.id ? task : t,
        )
        const time = (this.tasks.times[task.id] ??= {})
        if (task.status === 'running') time.start ??= at
        else time.end = at
      },
      onOutput: (chunk: string) => {
        // A command's own spinner redraws one line: keep its last state
        const lines = plainOutput(chunk)
          .split('\n')
          .map((line) => line.split('\r').filter(Boolean).at(-1) ?? '')
          .filter((line) => line.trim())
        this.tasks.log = [...this.tasks.log, ...lines].slice(-60)
      },
    }
  }

  /** Runs work, and closes the app when it was stopped or broke. */
  private work(job: () => Promise<void>): void {
    job().catch((error: Error) => {
      if (this.stop?.signal.aborted) this.exit({ kind: 'quit' })
      else this.exit({ kind: 'error', error })
    })
  }

  private upgrade(): void {
    this.session.state.path = this.path
    this.checked = []
    this.enter('upgrade')
    this.retry = () => this.upgrade()
    this.work(async () => {
      const hooks = this.startTasks(prepareTasks(this.path))
      const prepared = await prepare(this.session, {
        ...hooks,
        path: this.path,
        report: this.options.report,
        agents: this.options.agents,
      })
      await this.options.timing.sleep(HOLD_MS)
      this.stop?.signal.throwIfAborted()
      if (this.path === 'agent') {
        // An agent can fix a broken install; with nothing left, skip it
        const nothing =
          prepared.install.status !== 'failed' &&
          prepared.install.codegen !== 'failed' &&
          prepared.types?.length === 0 &&
          !prepared.crashes &&
          !this.session.sites().length
        if (nothing) this.toChoose()
        else this.exit({ kind: 'agent', prepared })
        return
      }
      const { install } = prepared
      if (install.status === 'failed' || install.codegen === 'failed') {
        this.tasks.failed = {
          title:
            install.status === 'failed'
              ? 'The upgrade failed'
              : 'Codegen failed',
          detail:
            install.status === 'failed'
              ? 'Fix what the package manager says below, then try again. Your code changes are safe.'
              : 'Fix what Panda says below, often in panda.config.ts, then try again.',
          log: install.log,
        }
        return
      }
      this.toFix()
    })
  }

  private toVerify(): void {
    this.enter('verify')
    this.showResults = false
    this.work(async () => {
      this.result = await verify(this.session, this.startTasks(verifyTasks()))
      await this.options.timing.sleep(HOLD_MS)
      this.stop?.signal.throwIfAborted()
      this.enter('done')
    })
  }

  // --- The stages of a person ----------------------------------------------

  private toFix(): void {
    this.sites = this.session.sites()
    if (this.sites.length) this.enter('fix')
    else this.toChoose()
  }

  private toChoose(): void {
    this.choices = this.session.openChoices()
    if (this.choices.length) this.enter('choose')
    else this.afterChoices()
  }

  private afterChoices(): void {
    const answers = this.session.forAgent()
    if (this.path === 'agent') {
      if (answers.length) this.exit({ kind: 'agent', answers })
      else this.toVerify()
    } else this.toTypes()
  }

  /**
   * From here to the end, a stage starts with work that takes a while. The
   * waiting screen is up before it: the cards' list can be empty by now, and
   * their keys have nothing to act on.
   */
  private toTypes(): void {
    this.enter('checking')
    this.work(async () => {
      const { onTask } = this.startTasks([TYPES_TASK, CRASHES_TASK])
      onTask({ ...TYPES_TASK, status: 'running' })
      const result = await this.session.typeErrors()
      this.stop?.signal.throwIfAborted()
      this.checked = 'errors' in result ? result.errors : []
      this.errors = this.checked.filter(this.session.typeIsOpen)
      if (this.errors.length) return this.enter('types')
      onTask({ ...TYPES_TASK, status: 'done' })
      await this.searchCrashes(onTask)
    })
  }

  private toCrashes(): void {
    this.enter('checking')
    this.work(async () => {
      const { onTask } = this.startTasks([CRASHES_TASK])
      await this.searchCrashes(onTask)
    })
  }

  private async searchCrashes(onTask: (task: Task) => void): Promise<void> {
    onTask({ ...CRASHES_TASK, status: 'running' })
    // A small app takes no time: stay long enough to read what this is
    const [crashes] = await Promise.all([
      this.findCrashes(),
      this.options.timing.sleep(HOLD_MS),
    ])
    this.crashes = crashes
    this.stop?.signal.throwIfAborted()
    if (this.crashes.length) this.enter('crashes')
    else this.toBehavior()
  }

  private async findCrashes(): Promise<RootSpot[]> {
    await this.session.findRoots()
    return this.session.openCrashes()
  }

  private toBehavior(): void {
    if (this.session.state.looks.length) this.enter('behavior')
    else this.toVerify()
  }

  /** After a card: the next one, or the next stage. */
  private nextSite(): void {
    this.settled++
    this.sites = this.session.sites()
    this.cursor = Math.min(this.cursor, Math.max(0, this.sites.length - 1))
    this.newCard()
    if (!this.sites.length) this.toChoose()
  }

  private undo(): void {
    const undone = this.session.undo()
    if (!undone) return
    if ('blocked' in undone) {
      this.say(
        `${undone.blocked} changed since then: undo it in your editor`,
        'warn',
      )
      return
    }
    const text = `Undone: ${undone.undone}`
    const was = this.view
    const settled = Math.max(0, this.settled - 1)
    if (was === 'crashes' && undone.stage === was) {
      this.settled = settled
      // Its own write isn't an edit to check
      this.watched = undefined
      this.recheckCrashes(text)
      return
    }
    // Back to where the step was made. Each of these goes on to the next
    // stage when there's nothing to show, so no screen opens empty
    this.toStage(undone.stage)
    if (this.view === was) this.settled = settled
    this.say(text, 'done')
  }

  private toStage(stage: StepStage): void {
    switch (stage) {
      case 'fix':
        // An agent has the TODOs on its path
        return this.path === 'hand' ? this.toFix() : this.toChoose()
      case 'choose':
        return this.toChoose()
      case 'types':
        this.errors = this.checked.filter(this.session.typeIsOpen)
        // Without a check since the agent had the app, check again
        return this.errors.length ? this.enter('types') : this.toTypes()
      case 'crashes':
        return this.toCrashes()
      case 'behavior':
        return this.toBehavior()
    }
  }

  private lookGroups(): LookGroup[] {
    const groups = new Map<string, LookGroup>()
    for (const look of this.session.state.looks) {
      const group = groups.get(look.title) ?? {
        title: look.title,
        text: look.text,
        places: [],
      }
      group.places.push(`${look.file}:${look.line}`)
      groups.set(look.title, group)
    }
    return [...groups.values()].sort(
      (a, b) => b.places.length - a.places.length,
    )
  }

  // --- Files ----------------------------------------------------------------

  private edit(file: string, line: number): void {
    const absolute = path.resolve(this.session.cwd, file)
    const command = editorCommand(absolute, line, this.options.env)
    if (command?.terminal) {
      this.exit({ kind: 'editor', argv: command.argv })
      return
    }
    if (command) this.options.system.launch(command.argv)
    else this.options.system.open(absolute)
    this.say(
      `Opened ${path.basename(file)}:${line}. Save it, and this updates.`,
    )
  }

  /** Looks at the card's file for an edit made outside. */
  private watch(): void {
    const file =
      this.view === 'fix'
        ? this.sites[this.cursor]?.file
        : this.view === 'types'
          ? this.errors[this.cursor]?.file
          : this.view === 'crashes'
            ? this.crashes[this.cursor]?.file
            : undefined
    if (!file) return
    const now = this.now()
    if (this.watched && now - this.watched.checked < WATCH_MS) return
    let mtime = 0
    try {
      mtime = statSync(path.resolve(this.session.cwd, file)).mtimeMs
    } catch {
      // Deleted: the card goes once the list is read again
    }
    const before = this.watched
    this.watched = { file, mtime, checked: now }
    const changed =
      before?.file === file
        ? before.mtime !== mtime
        : // Deleted before its card was up. A type error stays listed there
          !mtime && this.view !== 'types'
    if (!changed) return
    if (this.view === 'types') this.recheck()
    else if (this.view === 'crashes') this.recheckCrashes()
    else this.saved()
  }

  /** The person saved the file of a TODO card. */
  private saved(): void {
    const site = this.sites[this.cursor]
    const current = this.session.current(site)
    if (!current) {
      this.session.state.settled++
      this.nextSite()
      this.say(`${path.basename(site.file)}: that TODO is done`, 'done')
      return
    }
    this.sites[this.cursor] = current
    this.edited = true
    this.card = undefined
    this.say('Saved. Enter marks it done and deletes the TODO.')
  }

  /**
   * Reads the cards' list again while they stay on screen. A change during it
   * waits, and then only the newer answer counts.
   */
  private reread<T>(
    view: 'types' | 'crashes',
    read: () => Promise<T>,
    show: (answer: T) => void,
  ): void {
    if (this.checking) {
      this.again = () => this.reread(view, read, show)
      return
    }
    this.checking = true
    read()
      .then((answer) => {
        if (this.view === view && !this.again) show(answer)
      })
      .catch((error: Error) => this.exit({ kind: 'error', error }))
      .finally(() => {
        const { again } = this
        this.checking = false
        this.again = undefined
        if (this.view === view) again?.()
      })
  }

  private recheck(): void {
    this.reread(
      'types',
      () => this.session.typeErrors(),
      (result) => {
        if ('unavailable' in result) {
          this.say(
            `Types couldn’t be checked: ${result.unavailable}`.slice(0, 200),
            'warn',
          )
          return
        }
        const before = this.errors.length
        const file = this.errors[this.cursor].file
        this.checked = result.errors
        this.errors = this.checked.filter(this.session.typeIsOpen)
        const fixed = before - this.errors.length
        this.settled += Math.max(0, fixed)
        const same = this.errors.findIndex((error) => error.file === file)
        this.cursor =
          same >= 0
            ? same
            : Math.min(this.cursor, Math.max(0, this.errors.length - 1))
        this.newCard()
        this.say(
          fixed > 0
            ? `${plural(fixed, 'error')} gone`
            : fixed < 0
              ? `${plural(-fixed, 'error')} more than before`
              : 'Still there',
          fixed > 0 ? 'done' : 'warn',
        )
        if (!this.errors.length) this.toCrashes()
      },
    )
  }

  /** Search again: after a wrap, an undo or a save. */
  private recheckCrashes(done?: string): void {
    this.reread(
      'crashes',
      () => this.findCrashes(),
      (crashes) => {
        const fixed = this.crashes.length - crashes.length
        this.crashes = crashes
        this.settled += Math.max(0, fixed)
        this.cursor = Math.min(this.cursor, Math.max(0, crashes.length - 1))
        this.newCard()
        if (done) this.say(done, 'done')
        else if (fixed > 0) this.say(`${plural(fixed, 'part')} fixed`, 'done')
        else this.say('Still outside its root', 'warn')
        if (!crashes.length) this.toBehavior()
      },
    )
  }

  /** Opens the browser page with every open choice. */
  private openPreview(): void {
    try {
      const file = path.join(
        mkdtempSync(path.join(tmpdir(), 'cerberus-choices-')),
        'index.html',
      )
      const rest = this.choices.filter((_, i) => i !== this.cursor)
      // The one on screen first
      writeFileSync(
        file,
        previewPage([this.choices[this.cursor], ...rest], this.options.app),
      )
      this.options.system.open(file)
      this.say('Opened in your browser', 'done')
    } catch (error) {
      this.say(`No preview: ${(error as Error).message}`, 'warn')
    }
  }

  // --- Keys -----------------------------------------------------------------

  key(input: string, key: Key): void {
    const ctrlC = key.ctrl && input === 'c'
    const char = key.ctrl || key.meta ? '' : input
    if (['upgrade', 'verify', 'checking'].includes(this.view)) {
      return this.taskKey(char, key, ctrlC)
    }
    if (ctrlC || char === 'q' || key.escape) {
      if (this.view === 'done' && this.result?.clean && !ctrlC) {
        return this.exit({ kind: 'done', result: this.result })
      }
      return this.exit({ kind: 'quit' })
    }
    if (char === 'u' && this.view !== 'path') return this.undo()
    switch (this.view) {
      case 'path':
        return this.pathKey(key, char)
      case 'fix':
        return this.fixKey(key, char)
      case 'choose':
        return this.chooseKey(key, char)
      case 'types':
        return this.typeCardKey(key, char)
      case 'crashes':
        return this.crashCardKey(key, char)
      case 'behavior':
        return this.behaviorKey(key, char)
      case 'done':
        return this.doneKey(key, char)
    }
  }

  private taskKey(char: string, key: Key, ctrlC: boolean): void {
    const { failed } = this.tasks
    if (failed) {
      if (key.return) this.retry?.()
      else if (char === 'l' && failed.log) {
        this.options.system.open(path.resolve(this.session.cwd, INSTALL_LOG))
      } else if (char === 'g') this.guide(guideUrl('1-upgrade-the-packages'))
      else if (char === 'q' || key.escape || ctrlC) this.exit({ kind: 'quit' })
      return
    }
    if (!ctrlC) return
    // Once: after this step. Twice: now
    if (this.tasks.stopping) this.kill?.abort()
    this.tasks.stopping = true
    this.stop?.abort()
  }

  private guide(url = GUIDE_URL): void {
    this.options.system.open(url)
    this.say('Opened the guide')
  }

  private pathKey(key: Key, char: string): void {
    if (
      key.leftArrow ||
      key.rightArrow ||
      key.upArrow ||
      key.downArrow ||
      key.tab
    ) {
      this.pathCursor = this.pathCursor ? 0 : 1
      this.pathMovedAt = this.ms
    } else if (key.return) {
      this.path = this.pathCursor ? 'hand' : 'agent'
      this.upgrade()
    } else if (char === 'g') this.guide()
  }

  /** ←→ between cards. */
  private browse(key: Key, char: string, count: number): boolean {
    const by =
      key.leftArrow || key.upArrow || char === 'k'
        ? -1
        : key.rightArrow || key.downArrow || char === 'j'
          ? 1
          : 0
    if (!by) return false
    if (count > 1) {
      this.cursor = (this.cursor + by + count) % count
      this.newCard()
    }
    return true
  }

  private fixKey(key: Key, char: string): void {
    if (this.browse(key, char, this.sites.length)) return
    const site = this.sites[this.cursor]
    const place = `${path.basename(site.file)}:${site.line}`
    const suggestion = this.edited ? null : this.session.suggestion(site)
    if (key.return && suggestion) {
      this.session.applySuggestion(site)
      this.nextSite()
      this.say(`Applied to ${place}`, 'done')
    } else if ((key.return && this.edited) || char === 'x') {
      if (this.session.resolve(site)) {
        this.nextSite()
        this.say(`Marked ${place} done`, 'done')
      }
    } else if (key.return || char === 'e') this.edit(site.file, site.line)
    else if (char === 's') {
      this.session.skip(site)
      this.nextSite()
      this.say(`Skipped ${place}: its TODO stays`)
    } else if (char === 'g') this.guide(site.url || undefined)
  }

  private typeCardKey(key: Key, char: string): void {
    if (this.browse(key, char, this.errors.length)) return
    const error = this.errors[this.cursor]
    if (key.return || char === 'e') this.edit(error.file, error.line)
    else if (char === 'c') this.recheck()
    else if (char === 's') {
      this.session.skipType(error)
      const before = this.errors.length
      this.errors = this.errors.filter(this.session.typeIsOpen)
      this.settled += before - this.errors.length
      this.cursor = Math.min(this.cursor, Math.max(0, this.errors.length - 1))
      this.newCard()
      this.say('Skipped: it stays on the last screen')
      if (!this.errors.length) this.toCrashes()
    } else if (char === 'g') this.guide(guideUrl('5-component-namespaces'))
  }

  private crashCardKey(key: Key, char: string): void {
    // The lines can move until the search is back
    if (this.checking || this.browse(key, char, this.crashes.length)) return
    const spot = this.crashes[this.cursor]
    const place = `${path.basename(spot.file)}:${spot.line}`
    if (key.return && this.session.applyRootFix(spot)) {
      this.watched = undefined
      this.recheckCrashes(`Wrapped ${place}`)
    } else if (key.return || char === 'e') this.edit(spot.file, spot.line)
    else if (char === 'c') this.recheckCrashes()
    else if (char === 's') {
      this.session.skipCrash(spot)
      const before = this.crashes.length
      this.crashes = this.session.openCrashes()
      this.settled += before - this.crashes.length
      this.cursor = Math.min(this.cursor, Math.max(0, this.crashes.length - 1))
      this.newCard()
      this.say('Skipped: it will crash until it has a root')
      if (!this.crashes.length) this.toBehavior()
    } else if (char === 'g') this.guide(guideUrl('parts-need-their-root'))
  }

  private chooseKey(key: Key, char: string): void {
    const choice = this.choices[this.cursor]
    const count = choice.options.length + 1
    const by =
      key.upArrow || key.leftArrow || char === 'k'
        ? -1
        : key.downArrow || key.rightArrow || char === 'j' || key.tab
          ? 1
          : 0
    if (by) {
      this.choiceCursor = (this.choiceCursor + by + count) % count
      this.choiceMovedAt = this.ms
    } else if (char === 'p') this.openPreview()
    else if (char === 'l') this.showPlaces = !this.showPlaces
    else if (key.return) {
      const option = choice.options[this.choiceCursor]
      let text = 'Skipped: the TODOs stay'
      if (option) {
        const { places, left } = this.session.answer(choice, option)
        text = `${option.label}: ${plural(places, 'place')} changed${left ? `, ${left} left for ${this.path === 'agent' ? 'your agent' : 'you'}` : ''}`
      } else this.session.skipChoice(choice)
      this.settled++
      this.choices = this.session.openChoices()
      this.newCard()
      if (!this.choices.length) {
        // Spots an answer couldn't reach come back as cards
        if (this.path === 'hand' && this.session.sites().length) this.toFix()
        else this.afterChoices()
      }
      this.say(text, option ? 'done' : undefined)
    }
  }

  private behaviorKey(key: Key, char: string): void {
    const groups = this.lookGroups()
    if (key.return) return this.toVerify()
    if (key.upArrow || char === 'k' || key.downArrow || char === 'j') {
      const by = key.upArrow || char === 'k' ? -1 : 1
      this.cursor = (this.cursor + by + groups.length) % groups.length
      return
    }
    const group = groups[this.cursor]
    if (char === 'e') {
      const [, file, line] = /^(.*):(\d+)$/.exec(group.places[0]) ?? []
      this.edit(file, Number(line))
    } else if (char === 'x') {
      this.session.looksRight(group.title)
      this.cursor = Math.max(0, Math.min(this.cursor, groups.length - 2))
      this.say(`${group.title}: off the list`, 'done')
      if (groups.length === 1) this.toVerify()
    } else if (char === 'g') this.guide(guideUrl('6-changed-behavior'))
  }

  private doneKey(key: Key, char: string): void {
    const result = this.result as VerifyResult
    if (char === 'g') this.guide(guideUrl('6-changed-behavior'))
    else if (char === 'l' && result.clean) {
      this.showResults = !this.showResults
    } else if (char === 'c' && result.looks.length) {
      const text = this.lookGroups()
        .map((group) =>
          [
            `${group.title}: ${group.text}`,
            ...group.places.map((place) => `- ${place}`),
          ].join('\n'),
        )
        .join('\n\n')
      this.say(
        this.options.system.copy(text)
          ? 'Copied the list'
          : 'No clipboard tool found',
      )
    } else if (char === 'a' && !result.clean && this.options.claude) {
      this.session.unskip()
      this.path = 'agent'
      this.upgrade()
    } else if (key.return) {
      if (result.clean) return this.exit({ kind: 'done', result })
      this.path = 'hand'
      this.session.state.path = 'hand'
      this.session.unskip()
      this.toFix()
    }
  }

  /** The agent closed: pick up where it left. */
  afterAgent(answers: boolean): void {
    this.session.reload()
    if (answers) {
      this.session.agentApplied()
      this.toVerify()
    } else this.toChoose()
  }

  // --- Drawing --------------------------------------------------------------

  private siteCard(site: Site): Omit<CardModel, 'at' | 'checking'> {
    const { cwd } = this.session
    const fix = this.edited ? null : this.session.suggestion(site)
    return {
      index: this.settled + this.cursor + 1,
      total: this.settled + this.sites.length,
      kind: fix
        ? 'Suggested fix'
        : this.edited
          ? 'Your edit'
          : 'Needs your edit',
      title: ruleTitle(site),
      where: `${site.file}:${site.line}`,
      code: fix ? fixDiff(cwd, site, fix.source) : siteCode(cwd, site),
      note: fix ? (fix.check ?? fix.what) : site.message,
      action: {
        label: fix ? 'apply' : this.edited ? 'mark done' : 'open in editor',
        ready: Boolean(fix) || this.edited,
      },
      extra: 'todo',
    }
  }

  private typeCard(error: TypeError): Omit<CardModel, 'at' | 'checking'> {
    let code: CardModel['code'] = []
    try {
      code = codeAround(
        readFileSync(path.resolve(this.session.cwd, error.file), 'utf8'),
        error.line,
      )
    } catch {
      // The error can be in a file outside the app
    }
    return {
      index: this.settled + this.cursor + 1,
      total: this.settled + this.errors.length,
      kind: `Type error ${error.code}`,
      title: typeSummary(error).slice(0, 400),
      where: `${error.file}:${error.line}`,
      code,
      note:
        typeHint(error) ??
        'v2 types are stricter than v1’s. The migration guide’s §5 lists what changed for each component.',
      action: { label: 'open in editor', ready: false },
      extra: 'type',
    }
  }

  private crashCard(spot: RootSpot): Omit<CardModel, 'at' | 'checking'> {
    const { cwd } = this.session
    const fixed = this.session.rootFix(spot)
    let code: CardModel['code'] = []
    try {
      code =
        fixed === null
          ? codeAround(
              readFileSync(path.resolve(cwd, spot.file), 'utf8'),
              spot.line,
            )
          : changeDiff(cwd, spot.file, fixed)
    } catch {
      // Deleted since: the next search drops it
    }
    const more = spot.from.length - 1
    const from = `It renders from ${spot.from[0]}${more > 0 ? ` and ${plural(more, 'more place')}` : ''}.`
    return {
      index: this.settled + this.cursor + 1,
      total: this.settled + this.crashes.length,
      kind: spot.v1 ? 'Will crash, as in v1' : 'Will crash',
      title: `<${spot.part}> has no <${spot.root}> around it`,
      where: `${spot.file}:${spot.line}`,
      code,
      note:
        fixed === null
          ? `${from} It throws there. Put <${spot.root}> around it and the parts that belong with it.`
          : `${from} It throws there. If its <${spot.root}> is right next to it, move it in instead. The wrapper can add its own spacing.`,
      action: {
        label: fixed === null ? 'open in editor' : 'wrap it',
        ready: fixed !== null,
      },
      extra: 'crash',
    }
  }

  frame(frame: Omit<Frame, 'ms'>): Line[] {
    this.watch()
    const ms = this.ms
    const at = { ...frame, ms }
    const shell: Shell = {
      target: this.options.target,
      app: this.options.app,
      path: this.path,
      stage: STAGE_OF[this.view],
      notice: this.notice,
      canUndo: this.session.canUndo,
    }
    switch (this.view) {
      case 'path':
        return pathFrame(
          {
            target: this.options.target,
            app: this.options.app,
            cursor: this.pathCursor,
            movedAt: this.pathMovedAt,
            claude: this.options.claude,
            outlook: (this.outlook ??= this.session.outlook()),
          },
          at,
        )
      case 'upgrade':
        return tasksFrame(shell, this.tasks, at)
      case 'verify':
      case 'checking':
        return waitingFrame(shell, this.tasks, at)
      case 'fix':
      case 'crashes':
      case 'types': {
        const key = `${this.view}|${this.cursor}|${this.settled}|${this.edited}`
        if (this.card?.key !== key) {
          this.card = {
            key,
            model:
              this.view === 'fix'
                ? this.siteCard(this.sites[this.cursor])
                : this.view === 'crashes'
                  ? this.crashCard(this.crashes[this.cursor])
                  : this.typeCard(this.errors[this.cursor]),
          }
        }
        return cardFrame(
          shell,
          { ...this.card.model, at: this.cardAt, checking: this.checking },
          at,
        )
      }
      case 'choose':
        return choiceFrame(
          shell,
          {
            choice: this.choices[this.cursor],
            index: this.settled + 1,
            total: this.settled + this.choices.length,
            cursor: this.choiceCursor,
            movedAt: this.choiceMovedAt,
            at: this.cardAt,
            places: this.showPlaces,
          },
          at,
        )
      case 'behavior':
        return behaviorFrame(
          shell,
          { groups: this.lookGroups(), cursor: this.cursor },
          at,
        )
      case 'done': {
        const model: DoneModel = {
          result: this.result as VerifyResult,
          groups: this.lookGroups(),
          settled: this.session.state.settled,
          automatic: this.session.state.applied.length,
          agent: this.options.claude,
        }
        return model.result.clean && !this.showResults && celebrates(at)
          ? celebrationFrame(shell, model, at)
          : doneFrame(shell, model, at)
      }
    }
  }
}
