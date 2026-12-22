/**
 * Records the codemod's interactive mode from the real app: `main` runs `v2`
 * on the `docs/examples` of the `v1.9.0` tag (laid out like the v1 docs app,
 * with its Panda config), in a fake terminal whose clock follows real time.
 * The scan, the run and the report are real; only the terminal is captured.
 *
 *   bun scripts/src/codemod-art/record.ts gif <select|run|summary> [--out file.gif]
 *   bun scripts/src/codemod-art/record.ts shots --at 1200,2600,6000 [--out dir]
 *
 *   --cols <n>, --rows <n>  The window (default 120 × 70)
 *   --wordmark <file.ts>    Draw the splash with another baked wordmark (a
 *                           module like the package's art/wordmark.ts)
 *   --seed <n>              Ember field and snarls (default 7)
 *
 * Needs `CODEMOD_ART_DEPS` and `CODEMOD_ART_MONO` (see the README), and
 * ImageMagick (`magick`) for GIFs.
 */
import { execFileSync } from 'node:child_process'
import { EventEmitter } from 'node:events'
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { main } from '../../../packages/codemod/src/index'
import { WORDMARK } from '../../../packages/codemod/src/tui/art/wordmark'
import type { Terminal, Timing } from '../../../packages/codemod/src/tui/index'
import { framePng } from './frames'

/** Escape codes, to read a frame as text. */
// oxlint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g

const REPO = path.resolve(import.meta.dir, '../../..')
const V1_TAG = 'v1.9.0'

// --- The v1 app ------------------------------------------------------------------

/** A git repo with the v1.9.0 examples and Panda config, committed. */
export function createV1App() {
  const app = mkdtempSync(path.join(tmpdir(), 'codemod-record-'))
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: app, stdio: 'pipe' })
  const archive = execFileSync('git', ['archive', V1_TAG, 'docs/examples'], {
    cwd: REPO,
    maxBuffer: 1 << 28,
  })
  execFileSync('tar', ['-x', '--strip-components=1'], {
    cwd: app,
    input: archive,
  })
  const config = execFileSync(
    'git',
    ['show', `${V1_TAG}:docs/panda.config.ts`],
    {
      cwd: REPO,
    },
  )
  writeFileSync(path.join(app, 'panda.config.ts'), config)
  writeFileSync(
    path.join(app, 'package.json'),
    `${JSON.stringify(
      {
        name: 'cerberus-v1-app',
        private: true,
        dependencies: {
          '@cerberus-design/react': '^1.9.0',
          '@cerberus/panda-preset': '^1.9.0',
        },
      },
      null,
      2,
    )}\n`,
  )
  const installed = path.join(app, 'node_modules/@cerberus-design/react')
  mkdirSync(installed, { recursive: true })
  writeFileSync(path.join(installed, 'package.json'), '{"version":"1.9.0"}\n')
  // The summary recommends Claude Code when it's installed. Never run here
  const claude = path.join(app, 'node_modules/.bin/claude')
  mkdirSync(path.dirname(claude), { recursive: true })
  writeFileSync(claude, '#!/bin/sh\n')
  chmodSync(claude, 0o755)
  writeFileSync(path.join(app, '.gitignore'), 'node_modules\n')
  git('init', '-q', '-b', 'main')
  git('add', '-A')
  git(
    '-c',
    'user.name=Cerberus',
    '-c',
    'user.email=cerberus@example.com',
    'commit',
    '-qm',
    'A Cerberus v1 app',
  )
  return app
}

// --- A terminal that keeps every frame -------------------------------------------

class Stdout extends EventEmitter {
  isTTY = true
  frames: string[] = []
  constructor(
    public columns: number,
    public rows: number,
  ) {
    super()
  }
  write(data: string, callback?: () => void) {
    if (data.trim()) this.frames.push(data)
    if (callback) queueMicrotask(callback)
    return true
  }
}

class Stdin extends EventEmitter {
  isTTY = true
  private queue: string[] = []
  setRawMode() {}
  setEncoding() {}
  ref() {}
  unref() {}
  pause() {}
  resume() {}
  read() {
    return this.queue.shift() ?? null
  }
  press(key: string) {
    this.queue.push(key)
    this.emit('readable')
  }
}

/** The app's clock, moved by the recorder in steps that follow real time. */
class StepTiming implements Timing {
  ms = 0
  private sleepers: { until: number; wake: () => void }[] = []
  now() {
    return this.ms
  }
  advance(ms: number) {
    this.ms += ms
    const due = this.sleepers.filter((s) => s.until <= this.ms)
    this.sleepers = this.sleepers.filter((s) => s.until > this.ms)
    for (const sleeper of due) sleeper.wake()
  }
  sleep(ms: number) {
    return new Promise<void>((wake) => {
      this.sleepers.push({ until: this.ms + ms, wake })
    })
  }
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

export interface Session {
  timing: StepTiming
  stdout: Stdout
  stdin: Stdin
  exit: Promise<number>
  /** Move the clock `ms` (and real time with it); returns the frame drawn last. */
  step(ms: number): Promise<string>
  /** Plain text of the last frame. */
  text(): string
}

export function startSession(
  app: string,
  { cols = 120, rows = 70, seed = 7, argv = ['v2'] } = {},
): Session {
  const stdout = new Stdout(cols, rows)
  const stdin = new Stdin()
  const timing = new StepTiming()
  const exit = main(argv, {
    cwd: app,
    env: {
      COLORTERM: 'truecolor',
      TERM: 'xterm-256color',
      PATH: [path.join(app, 'node_modules/.bin'), process.env.PATH].join(
        path.delimiter,
      ),
    },
    isTTY: true,
    stdout: () => {},
    stderr: (text) => process.stderr.write(`${text}\n`),
    terminal: { stdin, stdout } as unknown as Terminal,
    tui: {
      timing,
      seed,
      debug: true,
      system: { copy: () => true, open: () => {} },
    },
  })
  return {
    timing,
    stdout,
    stdin,
    exit,
    async step(ms) {
      timing.advance(ms)
      await pause(ms)
      return stdout.frames.at(-1) ?? ''
    },
    text: () => (stdout.frames.at(-1) ?? '').replace(ANSI, ''),
  }
}

// --- Output ------------------------------------------------------------------------

const WIDTH = 1024
const cellFor = (cols: number) => {
  const w = (WIDTH - 24) / cols
  return { w, h: w * 2 }
}

/** Rows used by the tallest frame, so every frame of a GIF is one size. */
const usedRows = (frames: string[]) =>
  Math.max(
    ...frames.map(
      (f) =>
        f.replace(/\r/g, '').replace(ANSI, '').trimEnd().split('\n').length,
    ),
  )

export function writeGif(
  frames: string[],
  cols: number,
  out: string,
  { delay = 70, hold = 2500 } = {},
) {
  const dir = mkdtempSync(path.join(tmpdir(), 'codemod-gif-'))
  const rows = usedRows(frames)
  const files = frames.map((frame, i) => {
    const file = path.join(dir, `${String(i).padStart(4, '0')}.png`)
    writeFileSync(
      file,
      framePng(frame, { cols, rows }, { cell: cellFor(cols) }),
    )
    return file
  })
  const cs = Math.round(delay / 10)
  execFileSync('magick', [
    '-delay',
    String(cs),
    '-loop',
    '0',
    ...files.slice(0, -1),
    '-delay',
    String(Math.round(hold / 10)),
    files.at(-1) as string,
    '-layers',
    'Optimize',
    out,
  ])
  rmSync(dir, { recursive: true, force: true })
}

// --- CLI ---------------------------------------------------------------------------

const KEYS = { enter: '\r', q: 'q' }

async function waitFor(
  session: Session,
  text: string,
  step: number,
  max = 60000,
) {
  const frames: string[] = []
  for (let t = 0; t < max; t += step) {
    frames.push(await session.step(step))
    if (session.text().includes(text)) return frames
  }
  throw new Error(`"${text}" never showed:\n${session.text()}`)
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      cols: { type: 'string', default: '120' },
      rows: { type: 'string', default: '70' },
      seed: { type: 'string', default: '7' },
      wordmark: { type: 'string' },
      at: { type: 'string' },
      out: { type: 'string' },
    },
  })
  const [command, screen] = positionals
  const cols = Number(values.cols)
  const rows = Number(values.rows)
  if (values.wordmark) {
    const other = (await import(path.resolve(values.wordmark))) as {
      WORDMARK: typeof WORDMARK
    }
    Object.assign(WORDMARK, other.WORDMARK)
  }
  const app = createV1App()
  const session = startSession(app, { cols, rows, seed: Number(values.seed) })
  const STEP = 70
  try {
    if (command === 'shots') {
      const at = (values.at ?? '1200,2600,6000').split(',').map(Number)
      const out = values.out ?? '.'
      mkdirSync(out, { recursive: true })
      for (const ms of at) {
        while (session.timing.ms + STEP <= ms) await session.step(STEP)
        const frame = await session.step(ms - session.timing.ms || 1)
        const file = path.join(out, `select-${rows}r-${ms}ms.png`)
        writeFileSync(
          file,
          framePng(frame, { cols }, { cell: { w: 10, h: 20 } }),
        )
        console.log(`wrote ${file}`)
      }
    } else if (command === 'gif' && screen === 'select') {
      const frames: string[] = []
      while (session.timing.ms < 5600) frames.push(await session.step(STEP))
      writeGif(frames, cols, values.out ?? 'select.gif')
    } else if (
      command === 'gif' &&
      (screen === 'run' || screen === 'summary')
    ) {
      await waitFor(session, 'preview diff', STEP)
      // Let the checklist settle, then run
      for (let i = 0; i < 20; i++) await session.step(STEP)
      session.stdin.press(KEYS.enter)
      const run = await waitFor(session, 'LEFT TO SETTLE', STEP)
      if (screen === 'run') {
        // Ends on the finished run, before the summary draws in
        const done = run.findIndex((frame) =>
          frame.replace(ANSI, '').includes('Migrated to'),
        )
        writeGif(run.slice(0, done), cols, values.out ?? 'run.gif')
      } else {
        const summary = [run.at(-1) as string]
        // Until the cards are in and the fire has burned for a while
        for (let t = 0; t < 5000; t += STEP)
          summary.push(await session.step(STEP))
        writeGif(summary, cols, values.out ?? 'summary.gif', { hold: 3000 })
      }
    } else {
      console.error(
        'Usage: record.ts gif <select|run|summary> | shots --at <ms,…>',
      )
      process.exitCode = 2
    }
    session.stdin.press(KEYS.q)
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  } finally {
    rmSync(app, { recursive: true, force: true })
    process.exit(process.exitCode ?? 0)
  }
}
