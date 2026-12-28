/**
 * The guided part of the migration: what the codemod settles itself, what a
 * person confirms or chooses, and the final checks. Both paths use it, with
 * and without an agent. It holds no screens: the TUI and `finish` draw it.
 *
 * Progress is in the app: a spot is open while its TODO comment is there.
 * The state file keeps only what the code can't say (the v1 type errors, what
 * was skipped, what to look at), so stopping and coming back is safe.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { discoverFiles } from '../discover'
import { plainText } from '../handoff'
import { onV2 } from '../next-steps'
import { readProject } from '../packages'
import { DEFAULT_REPORT } from '../report'
import { RULES } from '../rules'
import { runTransformsAsync } from '../run'
import { findTodos } from '../todo'
import { TRANSFORM_GROUPS } from '../transforms/index'
import { addAlias, aliasLooks, styledSystemFolder, tsconfigOf } from './alias'
import { searchBehavior, type Look } from './behavior'
import {
  CHOICES_FILE,
  occurrences,
  readChoices,
  writeChoices,
  type Choice,
  type ChoiceOption,
  type ChoiceSite,
} from './choices'
import { RULE_CHOICES, applyOption, fixFor, valuesFor, type Fix } from './fixes'
import { ROOT_LOOKS, searchRoots, wrapInRoot, type RootSpot } from './roots'
import { openSites, withoutTodo, type Site } from './sites'
import {
  committedSources,
  newErrors,
  typeCheck,
  type TypeError,
} from './typecheck'

export const STATE_FILE = 'cerberus-v2-state.json'

export interface Applied {
  file: string
  line: number
  what: string
}

export interface Skipped {
  /** The site (`siteKey`) or the choice's id. */
  key: string
  file: string
  line: number
  text: string
}

export interface State {
  stateVersion: 1
  /** How the person chose to finish, to come back to it. */
  path?: 'agent' | 'hand'
  /** The type errors v1 had. `null`: not known. */
  baseline: TypeError[] | null
  /** Why there is no baseline. */
  baselineError?: string
  /** What the codemod settled by itself. */
  applied: Applied[]
  /** How many spots a person or an agent settled. */
  settled: number
  looks: Look[]
  skipped: Skipped[]
  /** Type errors (`typeKey`) and parts that will crash (`crashKey`) skipped. */
  skippedTypes: string[]
  skippedCrashes: string[]
  /** Whether §6 has been searched. */
  searched: boolean
  /** A person checked the parts whose root the codemod can't see. */
  rootsChecked?: boolean
  /** Files changed since the run, for the formatter. */
  touched: string[]
}

/** The group of MDX files in the list of spots to look at. */
export const MDX_LOOKS = 'MDX files to migrate'

const emptyState = (): State => ({
  stateVersion: 1,
  baseline: null,
  applied: [],
  settled: 0,
  looks: [],
  skipped: [],
  skippedTypes: [],
  skippedCrashes: [],
  searched: false,
  touched: [],
})

/** Names a spot across edits: its line can move, its code stays. */
export const siteKey = (site: Site): string =>
  `${site.file}|${site.rule ?? ''}|${site.message}`

/** Names a type error across edits: its line can move. */
export const typeKey = (error: TypeError): string =>
  `${error.file}|${error.code}|${error.message}`

/** The stage of `finish` by hand where a step was made. */
export type StepStage = 'fix' | 'choose' | 'types' | 'crashes' | 'behavior'

interface UndoStep {
  /** What it undid, to say so: `Outlined gradient`. */
  what: string
  stage: StepStage
  files: Array<{ file: string; before: string; after: string }>
  state: State
  choices: Choice[]
}

export interface VerifyResult {
  /** Type errors v1 didn't have; `null` when types couldn't be checked. */
  types: TypeError[] | null
  typesError?: string
  /** The dry re-run. */
  edits: number
  todos: number
  open: Skipped[]
  /** Parts that throw when they render: no root around them. */
  crashes: RootSpot[]
  looks: Look[]
  /** The app's build command: never run, always said. */
  build?: string
  /** Nothing left that the codemod knows of. */
  clean: boolean
}

/**
 * How many things are open: what stands between this and clean. The last
 * screen of `finish` and `check` both count with it.
 */
export const countOpen = ({
  todos,
  open,
  types,
  crashes,
}: Pick<VerifyResult, 'todos' | 'open' | 'types' | 'crashes'>): number =>
  // A skipped spot is a TODO too, except a choice an agent added without one
  Math.max(todos, open.length) + (types?.length ?? 0) + crashes.length

export class Session {
  readonly cwd: string
  state: State
  private history: UndoStep[] = []
  private paths: string[]
  private choiceList: Choice[]

  constructor(cwd: string, options: { report?: string } = {}) {
    this.cwd = cwd
    const file = path.join(cwd, STATE_FILE)
    this.state = existsSync(file)
      ? { ...emptyState(), ...JSON.parse(readFileSync(file, 'utf8')) }
      : emptyState()
    this.paths = ['.']
    const report = path.resolve(cwd, options.report ?? DEFAULT_REPORT)
    if (existsSync(report)) {
      try {
        const { paths, files, unscanned, dryRun, written, rootless } =
          JSON.parse(readFileSync(report, 'utf8'))
        this.reported = dryRun !== true && written !== false
        if (Array.isArray(paths) && paths.length) this.paths = paths
        this.unscanned = Array.isArray(unscanned) ? unscanned : []
        this.rootless = Array.isArray(rootless) ? rootless : []
        this.migrated = (files ?? []).flatMap((f: any) =>
          f.changed ? [f.file] : [],
        )
      } catch {
        // A report that doesn't parse only costs the file list
      }
    }
    this.choiceList = readChoices(cwd)
  }

  /** MDX files that import Cerberus: the codemod doesn't read MDX. */
  readonly unscanned: string[] = []
  /** Whether a report says the codemod changed the code (a dry run doesn't). */
  private readonly reported: boolean = false
  /** Parts without a root: the last search's, or the report's before one. */
  private rootless: RootSpot[] = []
  /** Files the codemod's run changed, from its report. */
  readonly migrated: string[] = []

  private files(): string[] {
    const paths = this.paths.filter((p) =>
      existsSync(path.resolve(this.cwd, p)),
    )
    return discoverFiles(paths.length ? paths : ['.'], this.cwd)
  }

  private read = (file: string) =>
    readFileSync(path.resolve(this.cwd, file), 'utf8')

  /** The file's source, or null once it's deleted. */
  private readable(file: string): string | null {
    try {
      return this.read(file)
    } catch {
      return null
    }
  }

  save(): void {
    writeFileSync(
      path.join(this.cwd, STATE_FILE),
      `${JSON.stringify(this.state, null, 2)}\n`,
    )
  }

  /** Write files as one step that `undo` takes back. */
  private commit(
    stage: StepStage,
    what: string,
    files: Map<string, string>,
    change: () => void,
  ) {
    const step: UndoStep = {
      what,
      stage,
      files: [...files].map(([file, after]) => ({
        file,
        before: this.read(file),
        after,
      })),
      state: structuredClone(this.state),
      choices: structuredClone(this.choiceList),
    }
    for (const [file, after] of files) {
      writeFileSync(path.resolve(this.cwd, file), after)
      if (!this.state.touched.includes(file)) this.state.touched.push(file)
    }
    change()
    this.history.push(step)
    this.save()
  }

  /**
   * Whether the codemod has run here. Upgrading the packages under v1 code
   * breaks the app, so `finish` asks first.
   */
  get started(): boolean {
    if (this.reported || existsSync(path.join(this.cwd, STATE_FILE)))
      return true
    const project = readProject(this.cwd)
    return !project || onV2(project) || this.allSites().length > 0
  }

  get canUndo(): boolean {
    return this.history.length > 0
  }

  /**
   * Take the last step back. Returns what it was and where it was made, or
   * says which file stopped it: one edited since then keeps the edit.
   */
  undo(): { undone: string; stage: StepStage } | { blocked: string } | null {
    const step = this.history.at(-1)
    if (!step) return null
    const edited = step.files.find(
      ({ file, after }) => this.readable(file) !== after,
    )
    if (edited) return { blocked: edited.file }
    this.history.pop()
    for (const { file, before } of step.files) {
      writeFileSync(path.resolve(this.cwd, file), before)
    }
    this.state = step.state
    if (step.choices.length || this.choiceList.length) {
      writeChoices(this.cwd, step.choices)
    }
    this.choiceList = step.choices
    this.save()
    return { undone: step.what, stage: step.stage }
  }

  // --- What the codemod does by itself ------------------------------------

  /** Record v1's type errors. Run it before the packages are upgraded. */
  async recordBaseline(): Promise<State> {
    const sources = await committedSources(this.cwd, this.migrated)
    if (this.migrated.length && !sources.size) {
      // Committed already, or no git: nothing to read v1's code from
      this.state.baselineError = 'git has no copy of the v1 code'
      this.save()
      return this.state
    }
    const result = await typeCheck(this.cwd, sources)
    if ('errors' in result) this.state.baseline = result.errors
    else this.state.baselineError = result.unavailable
    this.save()
    return this.state
  }

  /** Point `styled-system/*` at the app's folder. Says what it did. */
  addAlias(): { status: 'added' | 'found' | 'unsure'; detail: string } {
    const file = tsconfigOf(this.cwd)
    const done = (status: 'added' | 'found' | 'unsure', detail: string) => {
      const looks = aliasLooks(
        this.cwd,
        status === 'unsure' ? detail : undefined,
      )
      // `finish` can run again: list each once
      this.state.looks.push(
        ...looks.filter(
          (look) => !this.state.looks.some((l) => l.title === look.title),
        ),
      )
      this.save()
      return { status, detail }
    }
    if (!file) return done('found', 'no tsconfig.json')
    const edit = addAlias(
      readFileSync(file, 'utf8'),
      styledSystemFolder(this.cwd),
    )
    if ('found' in edit) return done('found', 'already there')
    if ('unsure' in edit) return done('unsure', edit.unsure)
    writeFileSync(file, edit.source)
    return done('added', 'tsconfig.json')
  }

  /** Apply every fix with one right answer. Returns how many. */
  async applyCertain(onProgress?: (done: number) => void): Promise<number> {
    let count = 0
    for (const absolute of this.files()) {
      const [first] = openSites([absolute], this.cwd)
      if (!first) continue
      const { file } = first
      let source = this.read(file)
      const start = source
      // One at a time: a fix moves the lines under it
      for (let tried = 0; ;) {
        const site = openSites([absolute], this.cwd)[tried]
        if (!site) break
        const fix = fixFor(source, file, site)
        if (fix?.confidence !== 'certain') {
          tried++
          continue
        }
        source = fix.source
        writeFileSync(absolute, source)
        this.state.applied.push({
          file,
          line: site.commentLine,
          what: fix.what,
        })
        if (fix.check) {
          this.state.looks.push({
            file,
            line: site.commentLine,
            title: fix.what,
            text: fix.check,
          })
        }
        count++
        onProgress?.(count)
      }
      if (source !== start && !this.state.touched.includes(file)) {
        this.state.touched.push(file)
      }
      await breathe()
    }
    this.save()
    return count
  }

  /** Search for §6's changed behavior, keeping v1's where an edit can. */
  async searchBehavior(): Promise<{ kept: number; looks: number }> {
    if (this.state.searched) {
      return { kept: 0, looks: this.state.looks.length }
    }
    let kept = 0
    const before = this.state.looks.length
    for (const absolute of this.files()) {
      const file = path.relative(this.cwd, absolute).split(path.sep).join('/')
      const source = readFileSync(absolute, 'utf8')
      const found = searchBehavior(source, file)
      if (!found) continue
      if (found.source !== source) {
        writeFileSync(absolute, found.source)
        if (!this.state.touched.includes(file)) this.state.touched.push(file)
      }
      kept += found.kept.length
      this.state.applied.push(...found.kept.map((k) => ({ ...k, file })))
      this.state.looks.push(...found.looks.map((look) => ({ ...look, file })))
      await breathe()
    }
    this.state.looks.push(
      ...this.unscanned.map((file) => ({
        file,
        line: 1,
        title: MDX_LOOKS,
        text: 'The codemod doesn’t read MDX. Apply the migration guide’s §5 renames in these by hand.',
      })),
    )
    this.state.searched = true
    this.save()
    return { kept, looks: this.state.looks.length - before }
  }

  /**
   * Search for parts outside their root (§6), in the code as it is now.
   * Returns the ones that will throw; the ones it can't tell join the spots
   * to look at.
   */
  async findRoots(): Promise<RootSpot[]> {
    this.rootless = await searchRoots({ cwd: this.cwd, files: this.files() })
    this.state.looks = [
      ...this.state.looks.filter((look) => look.title !== ROOT_LOOKS.title),
      ...(this.state.rootsChecked
        ? []
        : this.rootless
            .filter((spot) => spot.verdict === 'look')
            .map(({ file, line }) => ({ file, line, ...ROOT_LOOKS }))),
    ]
    // `check` only reads: a state file would say that the app was prepared
    if (existsSync(path.join(this.cwd, STATE_FILE))) this.save()
    return this.crashes()
  }

  /** The parts that will throw. */
  crashes(): RootSpot[] {
    return this.rootless.filter((spot) => spot.verdict === 'crash')
  }

  /** The parts whose root the last search couldn't see, and why. */
  unsureRoots(): RootSpot[] {
    return this.state.rootsChecked
      ? []
      : this.rootless.filter((spot) => spot.verdict === 'look')
  }

  /** The file with the part wrapped in its root, when that settles it. */
  rootFix(spot: RootSpot): string | null {
    const source = this.readable(spot.file)
    return source === null ? null : wrapInRoot(source, spot)
  }

  applyRootFix(spot: RootSpot): boolean {
    const source = this.rootFix(spot)
    if (source === null) return false
    this.commit(
      'crashes',
      `Wrapped <${spot.part}> in its root`,
      new Map([[spot.file, source]]),
      () => {
        this.state.settled++
      },
    )
    return true
  }

  /** Names a part across edits: its line can move, its code stays. */
  private crashKey(spot: RootSpot): string {
    const line = this.readable(spot.file)?.split('\n')[spot.line - 1] ?? ''
    return `${spot.file}|${spot.part}|${line.trim()}`
  }

  /** The parts that will throw, without the skipped ones. */
  openCrashes(): RootSpot[] {
    return this.crashes().filter(
      (spot) => !this.state.skippedCrashes.includes(this.crashKey(spot)),
    )
  }

  skipCrash(spot: RootSpot): void {
    this.commit('crashes', 'Skipped', new Map(), () => {
      this.state.skippedCrashes.push(this.crashKey(spot))
    })
  }

  // --- Spots a person or an agent settles ---------------------------------

  /** Every open spot, choices included. */
  allSites(): Site[] {
    return openSites(this.files(), this.cwd)
  }

  isSkipped(site: Site): boolean {
    return this.state.skipped.some((s) => s.key === siteKey(site))
  }

  /** Open spots that aren't part of a choice, and not skipped. */
  sites(): Site[] {
    return this.allSites().filter(
      (site) => !this.choiceTakes(site) && !this.isSkipped(site),
    )
  }

  /** The spots of `sites` that were skipped: their TODOs are in the code. */
  skippedSites(): Site[] {
    return this.allSites().filter(
      (site) => !this.choiceTakes(site) && this.isSkipped(site),
    )
  }

  /** Every skipped spot and choice that is still open, where it is now. */
  openSkipped(): Skipped[] {
    return [
      ...this.skippedSites().map((site) => ({
        key: siteKey(site),
        file: site.file,
        line: site.line,
        text: ruleTitle(site),
      })),
      ...this.skippedChoices().map(skippedChoice),
    ]
  }

  private choiceTakes(site: Site): boolean {
    const choice = site.rule ? RULE_CHOICES[site.rule] : undefined
    return Boolean(
      choice &&
      // Some spots of the rule have one right answer
      this.suggestion(site)?.confidence !== 'certain' &&
      applyOption(
        this.read(site.file),
        site.file,
        site,
        choice.options[0].id,
      ) !== null,
    )
  }

  /** The suggestion for a spot, or null. */
  suggestion(site: Site): Fix | null {
    const source = this.readable(site.file)
    return source === null ? null : fixFor(source, site.file, site)
  }

  /** The spot as it is on disk now, or null once its TODO is gone. */
  current(site: Site): Site | null {
    const absolute = path.resolve(this.cwd, site.file)
    const same = openSites([absolute], this.cwd).filter(
      (s) => siteKey(s) === siteKey(site),
    )
    // The nearest, when one file has several with the same message
    return (
      same.sort(
        (a, b) => Math.abs(a.line - site.line) - Math.abs(b.line - site.line),
      )[0] ?? null
    )
  }

  applySuggestion(site: Site): boolean {
    const now = this.current(site)
    const fix = now && this.suggestion(now)
    if (!fix) return false
    this.commit('fix', fix.what, new Map([[site.file, fix.source]]), () => {
      this.state.settled++
    })
    return true
  }

  /** The person fixed it in the editor: take the TODO away. */
  resolve(site: Site): boolean {
    const now = this.current(site)
    if (!now) return false
    const source = withoutTodo(this.read(site.file), now)
    this.commit('fix', 'Marked done', new Map([[site.file, source]]), () => {
      this.state.settled++
    })
    return true
  }

  skip(site: Site): void {
    this.commit('fix', 'Skipped', new Map(), () => {
      this.state.skipped.push({
        key: siteKey(site),
        file: site.file,
        line: site.line,
        text: ruleTitle(site),
      })
    })
  }

  // --- Choices --------------------------------------------------------------

  /** The rule choices from the open TODOs, then the agent's. */
  choices(): Choice[] {
    const byRule = new Map<string, Site[]>()
    for (const site of this.allSites()) {
      if (!this.choiceTakes(site)) continue
      byRule.set(site.rule as string, [
        ...(byRule.get(site.rule as string) ?? []),
        site,
      ])
    }
    const skipped = (id: string) => this.state.skipped.some((s) => s.key === id)
    const own = [...byRule].map(([rule, sites]): Choice => {
      const choice = RULE_CHOICES[rule]
      return {
        id: rule,
        title: choice.title,
        why: choice.why,
        sites: sites.map((site): ChoiceSite => ({
          file: site.file,
          line: site.line,
          values: valuesFor(this.read(site.file), site.file, site),
        })),
        preview: { scene: choice.scene },
        options: choice.options.map((option) => ({
          ...option,
          apply: 'codemod' as const,
        })),
        answer: null,
        status: skipped(rule) ? 'skipped' : 'open',
      }
    })
    return [
      ...own.sort((a, b) => b.sites.length - a.sites.length),
      ...this.choiceList.filter((choice) => !byRule.has(choice.id)),
    ]
  }

  openChoices(): Choice[] {
    return this.choices().filter((choice) => choice.status === 'open')
  }

  skippedChoices(): Choice[] {
    return this.choices().filter((choice) => choice.status === 'skipped')
  }

  /** Read the choices file again: an agent may have added some. */
  reload(): void {
    this.choiceList = readChoices(this.cwd)
  }

  /**
   * Apply an answer. `places` is how many spots changed; `left` how many
   * need an agent or an editor.
   */
  answer(
    choice: Choice,
    option: ChoiceOption,
  ): { places: number; left: number } {
    const files = new Map<string, string>()
    const read = (file: string) => files.get(file) ?? this.read(file)
    let places = 0
    let left = 0
    const own = RULE_CHOICES[choice.id] && !this.choiceList.includes(choice)
    if (own) {
      for (const file of new Set(choice.sites.map((site) => site.file))) {
        // Again after each edit, since lines move; `tried` ones stay
        for (let tried = 0; ;) {
          const todos = this.todosIn(read(file), file, choice.id)
          const todo = todos[tried]
          if (!todo) break
          const next = applyOption(read(file), file, todo, option.id)
          if (next === null) {
            tried++
            left++
          } else {
            files.set(file, next)
            places++
          }
        }
      }
    } else if (option.apply === 'codemod') {
      for (const edit of option.edits ?? []) {
        const source = read(edit.file)
        if (occurrences(source, edit.find) !== 1) {
          left++
          continue
        }
        // Not `replace` with a string: `$&` in code would be a pattern
        files.set(edit.file, source.split(edit.find).join(edit.replace))
        places++
      }
    } else left = choice.sites.length
    this.commit('choose', option.label, files, () => {
      this.state.settled += places
      if (own) return
      this.choiceList = this.choiceList.map((c) =>
        c.id === choice.id
          ? { ...c, answer: option.id, status: left ? 'agent' : 'applied' }
          : c,
      )
      writeChoices(this.cwd, this.choiceList)
    })
    return { places, left }
  }

  private todosIn(source: string, file: string, rule: string) {
    return openSitesIn(source, file).filter((todo) => todo.rule === rule)
  }

  skipChoice(choice: Choice): void {
    this.commit('choose', 'Skipped', new Map(), () => {
      this.state.skipped.push(skippedChoice(choice))
      this.choiceList = this.choiceList.map((c) =>
        c.id === choice.id ? { ...c, status: 'skipped' } : c,
      )
      if (this.choiceList.length) writeChoices(this.cwd, this.choiceList)
    })
  }

  /** Take everything skipped up again. */
  unskip(): void {
    this.state.skipped = []
    this.state.skippedTypes = []
    this.state.skippedCrashes = []
    this.choiceList = this.choiceList.map((choice) =>
      choice.status === 'skipped' ? { ...choice, status: 'open' } : choice,
    )
    if (this.choiceList.length) writeChoices(this.cwd, this.choiceList)
    this.save()
  }

  /** A person looked at these spots: they come off the list. */
  looksRight(title: string): void {
    this.commit('behavior', title, new Map(), () => {
      this.state.looks = this.state.looks.filter((l) => l.title !== title)
      if (title === ROOT_LOOKS.title) this.state.rootsChecked = true
    })
  }

  /** What is left after a run, before anything is applied. */
  outlook(): {
    automatic: number
    guided: number
    choices: number
    choicePlaces: number
    crashes: number
  } {
    const choices = this.openChoices()
    const sites = this.sites()
    const automatic = sites.filter(
      (site) => this.suggestion(site)?.confidence === 'certain',
    ).length
    return {
      automatic,
      guided: sites.length - automatic,
      choices: choices.length,
      choicePlaces: choices.reduce((sum, c) => sum + c.sites.length, 0),
      crashes: this.crashes().length,
    }
  }

  /** Answers the codemod couldn't apply, for an agent. */
  forAgent(): Choice[] {
    return this.choiceList.filter((choice) => choice.status === 'agent')
  }

  /** The agent applied them. */
  agentApplied(): void {
    this.choiceList = readChoices(this.cwd).map((choice) =>
      choice.status === 'agent' ? { ...choice, status: 'applied' } : choice,
    )
    if (this.choiceList.length) writeChoices(this.cwd, this.choiceList)
  }

  // --- Types and the end ----------------------------------------------------

  /** Type errors on disk that v1 didn't have. */
  async typeErrors(): Promise<
    { errors: TypeError[] } | { unavailable: string }
  > {
    const result = await typeCheck(this.cwd)
    return 'errors' in result
      ? { errors: newErrors(result.errors, this.state.baseline) }
      : result
  }

  typeIsOpen = (error: TypeError): boolean =>
    !this.state.skippedTypes.includes(typeKey(error))

  skipType(error: TypeError): void {
    this.commit('types', 'Skipped', new Map(), () => {
      this.state.skippedTypes.push(typeKey(error))
    })
  }

  /** What a second run of the codemod would do. Tells how far it is, 0 to 1. */
  async rerun(
    onProgress?: (part: number) => void,
  ): Promise<{ edits: number; todos: number }> {
    const transforms = TRANSFORM_GROUPS.v2
    // In slices: a large app takes a minute, and the screen stays alive
    const result = await runTransformsAsync({
      files: this.files(),
      transforms,
      cwd: this.cwd,
      write: false,
      onProgress: ({ index, done, total }) =>
        onProgress?.((index + done / total) / transforms.length),
    })
    return { edits: result.edits.length, todos: result.flags.length }
  }

  async verify(onRerun?: (part: number) => void): Promise<VerifyResult> {
    const types = await this.typeErrors()
    onRerun?.(0)
    const { edits, todos } = await this.rerun(onRerun)
    const open = this.openSkipped()
    const errors = 'errors' in types ? types.errors : null
    const crashes = await this.findRoots()
    return {
      types: errors,
      typesError: 'unavailable' in types ? types.unavailable : undefined,
      edits,
      todos,
      open,
      crashes,
      looks: this.state.looks,
      build: readProject(this.cwd)?.build,
      clean:
        errors?.length === 0 &&
        edits === 0 &&
        todos === 0 &&
        open.length === 0 &&
        crashes.length === 0,
    }
  }

  /** Remove the working files once everything is settled. */
  cleanUp(): void {
    for (const file of [STATE_FILE, CHOICES_FILE]) {
      rmSync(path.join(this.cwd, file), { force: true })
    }
  }
}

/** A flagged spot's title: what the rule flags, in plain words. */
export function ruleTitle(site: Pick<Site, 'rule' | 'message'>): string {
  const rule = site.rule as keyof typeof RULES
  return site.rule && Object.hasOwn(RULES, site.rule)
    ? plainText(RULES[rule].summary)
    : site.message
}

const skippedChoice = ({ id, title, sites }: Choice): Skipped => ({
  key: id,
  file: sites[0].file,
  line: sites[0].line,
  text: sites.length > 1 ? `${title} (${sites.length} places)` : title,
})

const openSitesIn = (source: string, file: string): Site[] =>
  findTodos(source).map((todo) => ({ ...todo, file }))

/** Let the screen draw between slices of work. */
const breathe = () => new Promise<void>((resolve) => setImmediate(resolve))
