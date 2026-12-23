/**
 * The interactive mode as an Ink app: splash and preflight with a dry scan
 * → transform checklist → run → summary. The screens are pure functions of
 * a model and the time; this component keeps the models, runs the scan and
 * the run, and handles keys.
 */
import { Box, Text, useApp, useInput, useWindowSize, type Key } from 'ink'
import { useEffect, useReducer, useState } from 'react'
import path from 'node:path'
import type { CliOptions } from '../args'
import { GUIDE_URL } from '../guide'
import { formatDiff } from '../output/plain'
import { importsCerberus } from '../preflight'
import { DEFAULT_REPORT, buildReport, writeReport } from '../report'
import { runTransformsAsync, type RunResult } from '../run'
import type { Transform } from '../types'
import { readFile } from 'node:fs/promises'
import type { ColorDepth } from './color'
import { fitHeight, toAnsi, type Line } from './line'
import type {
  DiffModel,
  Preflight,
  RunModel,
  Scan,
  SelectModel,
  SummaryModel,
  Versions,
} from './model'
import { clampScroll, diffFrame, diffPageSize } from './screens/diff'
import { HANDOFF_MS, barMinMs, runEnd, runFrame } from './screens/run'
import { UI_AT, selectFrame } from './screens/select'
import { offersAgent, stepCommands, summaryFrame } from './screens/summary'
import { writeSkill } from '../skill'
import { codemodCommand } from '../guided/command'
import { rootsAfterRun } from '../guided/roots'
import { Session } from '../guided/session'
import type { Path } from '../guided/tasks'
import type { Outlook } from './guided/cards'
import type { System } from './system'
import { makeSnarls } from './art/splash'
import { plural } from './widgets'

/** The app's clock, injectable so tests can step through time. */
export interface Timing {
  now(): number
  sleep(ms: number): Promise<void>
}

export const realTiming: Timing = {
  now: () => performance.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}

/** How the app ended. */
export interface Outcome {
  code: number
  /** Printed after the app, below its last frame (a dry run's diff). */
  after?: string
  error?: Error
  /** Enter on one of the summary's two cards: the guided part goes on. */
  handoff?: { path: Path; agent: string | null }
}

export interface AppProps {
  options: CliOptions
  /** Every transform of the group, for the checklist. */
  group: Transform[]
  /** Absolute paths. */
  files: string[]
  /** MDX files that import Cerberus, relative: listed, not transformed. */
  unscanned?: string[]
  cwd: string
  preflight: Preflight
  versions: Versions
  depth: ColorDepth
  seed: number
  timing: Timing
  system: System
  /** The agent enter opens (`claude`), or null: then it prints the prompt. */
  agent?: string | null
}

/** Without a checklist, the run starts once the preflight has built in. */
export const AUTO_RUN_AT = UI_AT + 1600
const FPS = 24
/** A stopped run stays on screen this long before the app exits. */
const STOPPED_MS = 600

/**
 * What every frame samples. A ticker renders the app 24 times a second, so
 * the run's callbacks write here without asking React for a render, and keys
 * write here because several can arrive before the next render (fast typing,
 * key repeat): each key sees what the one before it did.
 */
class Live {
  cursor = 0
  diff: DiffModel | null = null
  /** How far the dry scan is, 0 to 1. */
  scanProgress = 0
  /** When a key was pressed before the scan was done, on the select clock. */
  nudged?: number
  run: RunState | null = null
  ended = false
  /** When it last moved, on the summary's clock. */
  wayMovedAt?: number
  constructor(
    /** When the app started, on its clock. */
    readonly launched: number,
    public selected: boolean[],
    /** The way to finish that is highlighted: 0 the agent, 1 by hand. */
    public way: 0 | 1,
  ) {}
  move(by: number) {
    const count = this.selected.length
    this.cursor = (this.cursor + by + count) % count
  }
  toggle() {
    this.selected = this.selected.map((on, i) => (i === this.cursor ? !on : on))
  }
  switchWay(ms: number) {
    this.way = this.way ? 0 : 1
    this.wayMovedAt = ms
  }
  showDiff(diff: DiffModel | null) {
    this.diff = diff
  }
  scroll(by: number, rows: number) {
    const diff = this.diff as DiffModel
    diff.scroll = clampScroll(diff.scroll + by, diff.lines.length, rows)
  }
  scanned(progress: number) {
    this.scanProgress = progress
  }
  nudge(ms: number) {
    this.nudged = ms
  }
  started(run: RunState) {
    this.run = run
  }
  /** Marks the app ended. Returns false when it already was. */
  end() {
    if (this.ended) return false
    this.ended = true
    return true
  }
}

interface RunState {
  model: RunModel
  /** When the run started, on the app's clock. */
  start: number
  controller: AbortController
  transforms: Transform[]
  result?: RunResult
  runMs: number
  report?: SummaryModel['report']
  /** The skill `--skill` wrote once the run was done. */
  skill?: SummaryModel['skill']
  /** What the written files still need. */
  outlook?: Outlook
}

const relative = (cwd: string, file: string) =>
  path.relative(cwd, file).split(path.sep).join('/')

/** Files that import Cerberus, reading in slices so the splash keeps moving. */
async function countCerberusFiles(
  files: string[],
  signal: AbortSignal,
  onFile: (done: number) => void,
) {
  let count = 0
  for (const [i, file] of files.entries()) {
    if (importsCerberus(await readFile(file, 'utf8'))) count++
    signal.throwIfAborted()
    onFile(i + 1)
  }
  return count
}

export function App(props: AppProps) {
  const { options, group, files, cwd, preflight, versions, timing, system } =
    props
  const { exit } = useApp()
  const { columns, rows } = useWindowSize()
  const [, tick] = useReducer((n: number) => n + 1, 0)
  const prompt = !options.yes && !options.picked
  const [live] = useState(
    () =>
      new Live(
        timing.now(),
        group.map((transform) => options.transforms.includes(transform)),
        props.agent ? 0 : 1,
      ),
  )
  const [snarls] = useState(() => makeSnarls(props.seed))
  const [scanned, setScanned] = useState<Extract<Scan, { done: true }>>()
  const [notice, setNotice] = useState<SummaryModel['notice']>()

  const finish = (outcome: Outcome) => {
    if (live.end()) exit(outcome)
  }

  useEffect(() => {
    const id = setInterval(tick, 1000 / FPS)
    return () => clearInterval(id)
  }, [])

  // The dry scan behind the checklist's counts
  useEffect(() => {
    if (!prompt) return
    const controller = new AbortController()
    const started = timing.now()
    const totals = group.map(
      (transform) =>
        files.filter((file) => transform.accepts(relative(cwd, file))).length,
    )
    // Every transform reads its files, then every file is read once more for
    // its imports: the bar fills over both
    const steps = totals.reduce((a, b) => a + b, 0) + files.length
    runTransformsAsync({
      files,
      transforms: group,
      cwd,
      write: false,
      signal: controller.signal,
      onProgress: ({ index, done }) => {
        const before = totals.slice(0, index).reduce((a, b) => a + b, 0)
        live.scanned((before + done) / steps)
      },
    })
      .then(async (result) => {
        const read = steps - files.length
        const cerberusFiles = await countCerberusFiles(
          files,
          controller.signal,
          (done) => live.scanned((read + done) / steps),
        )
        setScanned({
          done: true,
          result,
          cerberusFiles,
          ms: timing.now() - started,
          at: timing.now() - live.launched,
        })
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) finish({ code: 1, error })
      })
    return () => controller.abort()
    // Runs once, on launch
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Writes the migration skill (`--skill`), or says why it couldn't. */
  function addSkill(): SummaryModel['skill'] {
    try {
      return writeSkill({
        cwd,
        agents: options.agents,
        version: versions.codemod,
      })
    } catch (error) {
      return { error: (error as Error).message }
    }
  }

  function startRun(transforms: Transform[]) {
    const start = timing.now()
    const at = () => timing.now() - start
    const model: RunModel = {
      versions,
      paths: options.paths,
      dryRun: options.dryRun,
      files: files.length,
      bars: transforms.map((transform) => {
        const total = files.filter((f) =>
          transform.accepts(relative(cwd, f)),
        ).length
        return { transform, total, minMs: barMinMs(total), samples: [] }
      }),
      feed: [],
      predictedEdits: scanned
        ? transforms.reduce(
            (sum, t) => sum + scanned.result.counts[t.name].edits,
            0,
          )
        : undefined,
      stopping: false,
      stopped: false,
    }
    if (model.bars[0]) model.bars[0].start = 0
    const state: RunState = {
      model,
      start,
      controller: new AbortController(),
      transforms,
      runMs: 0,
    }
    live.started(state)
    let current = 0
    let held = 0
    runTransformsAsync({
      files,
      unscanned: props.unscanned,
      transforms,
      cwd,
      write: !options.dryRun,
      signal: state.controller.signal,
      onEdit: (edit) => {
        const bar = model.bars[current]
        const done = bar.samples.at(-1)?.[1] ?? 0
        model.feed.push({
          edit,
          bar: current,
          at: at(),
          progress: Math.min(1, (done + 1) / bar.total),
        })
      },
      onProgress: ({ index, done }) => {
        model.bars[index].samples.push([at(), done])
      },
      // Hold until the bar is full on screen, then start the next one
      onTransformEnd: async (_, index) => {
        const bar = model.bars[index]
        const wait = (bar.start as number) + bar.minMs - at()
        if (wait > 0) {
          held += wait
          await timing.sleep(wait)
        }
        current = index + 1
        if (model.bars[current]) model.bars[current].start = at()
      },
    })
      .then(async (result) => {
        result.rootless = await rootsAfterRun(result, { files, cwd })
        return result
      })
      .then(
        (result) => {
          state.runMs = Math.max(0, at() - held)
          let report: SummaryModel['report']
          try {
            report = {
              file: writeReport(
                cwd,
                options.report ?? DEFAULT_REPORT,
                buildReport(
                  result,
                  { ...options, transforms },
                  versions.codemod,
                ),
              ),
            }
          } catch (error) {
            report = { error: (error as Error).message }
          }
          state.report = report
          if (options.skill && !options.dryRun && !result.unwritten) {
            state.skill = addSkill()
          }
          if (!options.dryRun && !result.unwritten) {
            try {
              state.outlook = new Session(cwd, {
                report: options.report,
              }).outlook()
            } catch {
              // The counts are a preview: the guided part reads the files again
            }
          }
          state.result = result
        },
        async (error: Error) => {
          if (!state.controller.signal.aborted) {
            finish({ code: 1, error })
            return
          }
          model.stopped = true
          await timing.sleep(STOPPED_MS)
          finish({ code: 130 })
        },
      )
  }

  // Without a checklist, the run starts by itself
  useEffect(() => {
    if (!prompt && !live.run && timing.now() - live.launched >= AUTO_RUN_AT) {
      startRun(options.transforms)
    }
  })

  /** What is on screen now, and its clock. */
  const viewNow = () => {
    const state = live.run
    if (!state)
      return {
        view: 'select' as const,
        ms: timing.now() - live.launched,
        state,
      }
    const ms = timing.now() - state.start
    const end = runEnd(state.model)
    return state.result && end !== undefined && ms >= end + HANDOFF_MS
      ? { view: 'summary' as const, ms: ms - end - HANDOFF_MS, state }
      : { view: 'run' as const, ms, state }
  }

  const summary = (): SummaryModel => {
    const done = live.run as Required<RunState>
    return {
      versions,
      paths: options.paths,
      dryRun: options.dryRun,
      transforms: done.transforms,
      result: done.result,
      runMs: done.runMs,
      report: done.report,
      notice,
      skill: done.skill,
      agent: props.agent ?? null,
      outlook: done.outlook,
      cursor: live.way,
      movedAt: live.wayMovedAt,
    }
  }
  const select = (): SelectModel => ({
    versions,
    preflight,
    scan: prompt
      ? (scanned ?? { done: false, progress: live.scanProgress })
      : undefined,
    transforms: group,
    selected: live.selected,
    cursor: live.cursor,
    prompt,
    nudge: live.nudged,
    seed: props.seed,
    snarls,
  })
  const openDiff = (title: string, result: RunResult) =>
    live.showDiff({
      target: versions.target,
      title,
      lines: formatDiff(result).split('\n'),
      scroll: 0,
    })

  useInput((input, key) => {
    handleKey(input, key)
    // Show what the key did now, not on the next tick
    tick()
  })

  function handleKey(input: string, key: Key) {
    const ctrlC = key.ctrl && input === 'c'
    if (live.diff) {
      const page = diffPageSize(rows)
      const scrollBy = (n: number) => live.scroll(n, rows)
      if (key.escape || input === 'q' || input === 'd' || ctrlC)
        live.showDiff(null)
      else if (key.upArrow || input === 'k') scrollBy(-1)
      else if (key.downArrow || input === 'j') scrollBy(1)
      else if (input === ' ' || key.pageDown) scrollBy(page)
      else if (input === 'b' || key.pageUp) scrollBy(-page)
      return
    }
    const { view, ms, state } = viewNow()
    if (view === 'select') {
      if (ctrlC) return finish({ code: 130 })
      if (input === 'q' || key.escape) return finish({ code: 0 })
      if (!prompt) return
      // The checklist is sealed until the scan is done: answer, don't act
      if (!scanned) {
        if (key.return || key.upArrow || key.downArrow || input === ' ') {
          live.nudge(ms)
        }
        return
      }
      if (key.upArrow || input === 'k') live.move(-1)
      if (key.downArrow || input === 'j') live.move(1)
      if (input === ' ') live.toggle()
      if (input === 'd' && scanned.result.changed.length) {
        openDiff(
          `preview · ${plural(group.length, 'transform')}`,
          scanned.result,
        )
      }
      if (key.return && live.selected.some(Boolean)) {
        startRun(group.filter((_, i) => live.selected[i]))
      }
      return
    }
    if (view === 'run') {
      if (ctrlC && state && !state.result && !state.model.stopping) {
        state.model.stopping = true
        state.controller.abort(new Error('Stopped'))
      }
      return
    }
    const done = summary()
    const agent = offersAgent(done)
    if (agent && (key.leftArrow || key.rightArrow || key.tab)) {
      live.switchWay(ms)
      // ctrl+c reads as input 'c' too: it quits, it doesn't copy
    } else if (input === 'c' && !key.ctrl && !agent) {
      const commands = stepCommands(
        options.dryRun,
        done.result.project,
        done.result.edits.length,
      )
      setNotice({
        at: ms,
        text: system.copy(commands.join('\n'))
          ? `Copied ${plural(commands.length, 'command')}`
          : 'No clipboard tool found: the commands are above',
      })
    } else if (input === 'r' && 'file' in done.report) {
      system.open(path.resolve(cwd, done.report.file))
      setNotice({ at: ms, text: 'Opening the report…' })
    } else if (input === 'g') {
      system.open(GUIDE_URL)
      setNotice({ at: ms, text: 'Opening the guide…' })
    } else if (input === 'd' && done.result.changed.length) {
      openDiff(options.dryRun ? 'would change' : 'changed', done.result)
    } else if (key.return && agent) {
      finish({
        code: done.result.errors.length ? 1 : 0,
        handoff: {
          path: live.way ? 'hand' : 'agent',
          agent: props.agent ?? null,
        },
      })
    } else if (input === 'q' || key.return || key.escape || ctrlC) {
      finish({
        code: done.result.errors.length ? 1 : 0,
        after:
          options.dryRun && done.result.changed.length
            ? formatDiff(done.result)
            : agent
              ? `Finish later with: ${codemodCommand(versions.codemod)} finish`
              : undefined,
      })
    }
  }

  const { view, ms, state } = viewNow()
  const frame = { cols: columns, rows, ms }
  const lines: Line[] = live.diff
    ? diffFrame(live.diff, frame)
    : view === 'select'
      ? selectFrame(select(), frame)
      : view === 'run'
        ? runFrame((state as RunState).model, frame)
        : summaryFrame(summary(), frame)
  // One row short of the window: a frame as tall as the window scrolls it
  return (
    <Box flexDirection="column">
      {fitHeight(lines, rows - 1).map((line, i) => (
        // Lines have no identity beyond their row
        // oxlint-disable-next-line react/no-array-index-key
        <Text key={i}>{toAnsi(line, props.depth) || ' '}</Text>
      ))}
    </Box>
  )
}
