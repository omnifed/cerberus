/**
 * The keyboard for one app. Ink keeps a read open on its stdin after it
 * exits, and that read swallows the next key: the first one typed into the
 * agent that opens next. A stream of our own can be closed with the app.
 */
import { closeSync, openSync } from 'node:fs'
import { ReadStream } from 'node:tty'

export interface TerminalInput {
  stdin: NodeJS.ReadStream
  close(): void
}

export function terminalInput(
  stdin: NodeJS.ReadStream,
  platform: string = process.platform,
): TerminalInput {
  const shared = { stdin, close: () => {} }
  // Only the real terminal has a second way in; tests pass their own stream
  if (stdin !== process.stdin || !stdin.isTTY || platform === 'win32') {
    return shared
  }
  let fd: number | undefined
  try {
    fd = openSync('/dev/tty', 'r')
    const own = new ReadStream(fd) as unknown as NodeJS.ReadStream
    return { stdin: own, close: () => void own.destroy() }
  } catch {
    if (fd !== undefined) closeSync(fd)
    return shared
  }
}
