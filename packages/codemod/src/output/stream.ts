/**
 * Writing to the process's output streams. A reader that closes the pipe
 * early (`cerberus-codemod v2 --dry-run | head`) ends the output, not the
 * run: the rest is dropped and the exit code is kept.
 */

export interface WritableLike {
  write(text: string): unknown
  on(event: 'error', listener: (error: NodeJS.ErrnoException) => void): unknown
}

/** A line writer for `stream` that goes quiet once the reader is gone. */
export function lineWriter(stream: WritableLike): (text: string) => void {
  let closed = false
  stream.on('error', (error) => {
    if (error.code !== 'EPIPE') throw error
    closed = true
  })
  return (text) => {
    if (!closed) stream.write(`${text}\n`)
  }
}
