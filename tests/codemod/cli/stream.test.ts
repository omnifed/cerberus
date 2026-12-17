/**
 * Output that survives a reader closing the pipe early:
 * `cerberus-codemod v2 --dry-run | head`.
 */
import { lineWriter } from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

let dir: string

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-stream-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

describe('lineWriter', () => {
  class Stream extends EventEmitter {
    written: string[] = []
    write(text: string) {
      this.written.push(text)
      return true
    }
  }

  test('writes lines until the reader closes the pipe', () => {
    const stream = new Stream()
    const line = lineWriter(stream)
    line('one')
    stream.emit(
      'error',
      Object.assign(new Error('write EPIPE'), { code: 'EPIPE' }),
    )
    line('two')
    expect(stream.written).toEqual(['one\n'])
  })

  test('other errors still throw', () => {
    const stream = new Stream()
    lineWriter(stream)
    expect(() =>
      stream.emit('error', Object.assign(new Error('nope'), { code: 'EIO' })),
    ).toThrow('nope')
  })

  // Bun swallows EPIPE; Node crashes on it, and the published bin runs on
  // Node. Node runs the TypeScript source directly (type stripping).
  const pipe = (body: string) => {
    const stream = path.resolve(
      import.meta.dir,
      '../../../packages/codemod/src/output/stream.ts',
    )
    const script = `import { lineWriter } from ${JSON.stringify(stream)}\n${body}`
    const file = path.join(dir, 'pipe.mjs')
    writeFileSync(file, script)
    const result = spawnSync(
      'bash',
      ['-c', `node "${file}" | head -1 >/dev/null; echo "\${PIPESTATUS[0]}"`],
      { encoding: 'utf8' },
    )
    return { code: result.stdout.trim(), stderr: result.stderr }
  }

  test('under Node, a plain write crashes when the reader goes early', () => {
    const { code, stderr } = pipe(
      `for (let i = 0; i < 200000; i++) process.stdout.write('line ' + i + '\\n')`,
    )
    expect(code).toBe('1')
    expect(stderr).toContain('EPIPE')
  })

  test("under Node, lineWriter exits quietly with the run's own code", () => {
    const { code, stderr } = pipe(
      `const line = lineWriter(process.stdout)\nfor (let i = 0; i < 200000; i++) line('line ' + i)\nprocess.exitCode = 3`,
    )
    expect(stderr).toBe('')
    expect(code).toBe('3')
  })
})
