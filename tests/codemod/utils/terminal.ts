/**
 * A fake terminal for driving the interactive mode in-process: a stdout that
 * keeps the frames Ink writes (in debug mode, each frame whole), a stdin that
 * takes key presses, and a clock that only moves when the test says so.
 */
import type { Terminal, Timing } from '@cerberus-design/codemod/tui'
import { EventEmitter } from 'node:events'

export const KEYS = {
  up: '\x1b[A',
  down: '\x1b[B',
  right: '\x1b[C',
  left: '\x1b[D',
  enter: '\r',
  escape: '\x1b',
  space: ' ',
  ctrlC: '\x03',
  pageDown: '\x1b[6~',
  pageUp: '\x1b[5~',
} as const

// oxlint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07/g

export class FakeStdout extends EventEmitter {
  isTTY = true
  frames: string[] = []
  constructor(
    public columns = 120,
    public rows = 70,
  ) {
    super()
  }
  write(data: string, callback?: () => void) {
    if (data.trim()) this.frames.push(data)
    // Ink waits for a write's callback before it resolves the exit
    if (callback) queueMicrotask(callback)
    return true
  }
  /** The last frame as plain text. */
  lastFrame() {
    return (this.frames.at(-1) ?? '').replace(ANSI, '')
  }
  /** The last frame with its escape codes. */
  lastRaw() {
    return this.frames.at(-1) ?? ''
  }
}

export class FakeStdin extends EventEmitter {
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
  press(...keys: string[]) {
    for (const key of keys) {
      this.queue.push(key)
      this.emit('readable')
    }
  }
}

/** A clock that moves only on `advance`. A `sleep` ends once it has moved far enough. */
export class FakeTiming implements Timing {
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

export function fakeTerminal(columns = 120, rows = 70) {
  const stdout = new FakeStdout(columns, rows)
  const stdin = new FakeStdin()
  return {
    stdout,
    stdin,
    terminal: { stdin, stdout } as unknown as Terminal,
  }
}

/** Wait until `check` passes, polling the real clock. */
export async function until(
  check: () => boolean,
  what: string | (() => string),
  timeout = 5000,
  poll?: () => void,
): Promise<void> {
  const end = Date.now() + timeout
  while (!check()) {
    poll?.()
    if (Date.now() > end) {
      throw new Error(
        `Timed out waiting for ${typeof what === 'string' ? what : what()}`,
      )
    }
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
}
