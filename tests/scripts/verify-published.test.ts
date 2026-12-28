import { describe, expect, test } from 'bun:test'
import path from 'node:path'
import {
  lookUp,
  registryFor,
  waitForVersion,
} from 'scripts/src/verify-published/registry.mjs'
import {
  annotation,
  describeResult,
  duration,
} from 'scripts/src/verify-published/report.mjs'

const ROOT = path.resolve(import.meta.dir, '../..')
const jsr = { registry: 'jsr', name: '@cerberus/tokens', version: '2.1.0' }
const npm = {
  registry: 'npm',
  name: '@cerberus-design/react',
  version: '2.1.0',
}

type Reply = Response | Error
const published = () => Response.json({ manifest: {} })
const missing = () => new Response('404 - Not Found', { status: 404 })
const down = () => new Response('Bad gateway', { status: 502 })

/** Answers with each reply in turn, then keeps repeating the last one. */
function registryStub(...replies: (() => Reply)[]) {
  const urls: string[] = []
  const fetch = async (url: string) => {
    const reply = replies[Math.min(urls.length, replies.length - 1)]()
    urls.push(url)
    if (reply instanceof Error) throw reply
    return reply
  }
  return { fetch: fetch as unknown as typeof globalThis.fetch, urls }
}

/** A clock that only moves when something sleeps. */
function fakeClock() {
  let time = 0
  const sleeps: number[] = []
  return {
    sleeps,
    now: () => time,
    sleep: async (ms: number) => {
      sleeps.push(ms)
      time += ms
    },
  }
}

describe('lookUp', () => {
  test('asks for the exact version', async () => {
    const onJsr = registryStub(published)
    expect(await lookUp({ ...jsr, fetch: onJsr.fetch })).toMatchObject({
      status: 'published',
    })
    expect(onJsr.urls).toEqual([
      'https://jsr.io/@cerberus/tokens/2.1.0_meta.json',
    ])

    const onNpm = registryStub(() => Response.json({ version: '2.1.0' }))
    expect(await lookUp({ ...npm, fetch: onNpm.fetch })).toMatchObject({
      status: 'published',
    })
    expect(onNpm.urls).toEqual([
      'https://registry.npmjs.org/@cerberus-design/react/2.1.0',
    ])
  })

  test('only a 404 means that the version is absent', async () => {
    expect(await lookUp({ ...jsr, ...registryStub(missing) })).toEqual({
      status: 'absent',
      detail: 'HTTP 404',
    })
  })

  test.each([
    ['a server error', down, 'HTTP 502'],
    ['a rate limit', () => new Response('', { status: 429 }), 'HTTP 429'],
    ['no connection', () => new Error('Unable to connect'), 'Unable'],
    ['an HTML page', () => new Response('<html>'), 'unexpected'],
    [
      'another version',
      () => Response.json({ version: '2.0.0' }),
      'unexpected',
    ],
    ['a null body', () => Response.json(null), 'unexpected'],
  ])('%s says nothing about the version', async (_, reply, detail) => {
    for (const target of [jsr, npm]) {
      const result = await lookUp({ ...target, ...registryStub(reply) })
      expect(result.status).toBe('unknown')
      expect(result.detail).toContain(detail)
    }
  })

  test('gives up on a request that hangs', async () => {
    const fetch = ((_: string, { signal }: RequestInit) =>
      new Promise((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(signal.reason))
      })) as unknown as typeof globalThis.fetch
    const result = await lookUp({ ...jsr, fetch, requestTimeoutMs: 5 })
    expect(result.status).toBe('unknown')
    expect(result.detail).toContain('timed out')
  })

  test('rejects a registry it does not know', () => {
    expect(() => registryFor('nmp')).toThrow('Use one of: jsr, npm')
  })
})

describe('waitForVersion', () => {
  test('returns at once when the version is there', async () => {
    const clock = fakeClock()
    const stub = registryStub(published)
    expect(
      await waitForVersion({ ...jsr, ...clock, ...stub, timeoutMs: 900_000 }),
    ).toMatchObject({ status: 'published', attempts: 1, elapsedMs: 0 })
    expect(clock.sleeps).toEqual([])
  })

  test('keeps looking while the registry is slow or down', async () => {
    const clock = fakeClock()
    const stub = registryStub(missing, down, missing, missing, published)
    expect(
      await waitForVersion({ ...jsr, ...clock, ...stub, timeoutMs: 900_000 }),
    ).toMatchObject({ status: 'published', attempts: 5, elapsedMs: 65_000 })
    expect(clock.sleeps).toEqual([5_000, 10_000, 20_000, 30_000])
  })

  test('stops at the limit, after a last look', async () => {
    const clock = fakeClock()
    const stub = registryStub(missing)
    expect(
      await waitForVersion({ ...jsr, ...clock, ...stub, timeoutMs: 40_000 }),
    ).toMatchObject({ status: 'absent', attempts: 5, elapsedMs: 40_000 })
    expect(clock.sleeps).toEqual([5_000, 10_000, 20_000, 5_000])
  })

  test('reports each attempt', async () => {
    const waits: number[] = []
    await waitForVersion({
      ...jsr,
      ...fakeClock(),
      ...registryStub(missing, published),
      timeoutMs: 60_000,
      onAttempt: ({ waitMs }: { waitMs: number }) => waits.push(waitMs),
    })
    expect(waits).toEqual([5_000, 0])
  })
})

describe('describeResult', () => {
  const result = (status: string) => ({
    status,
    detail: 'HTTP 502',
    attempts: 3,
    elapsedMs: 90_000,
  })

  test('a published version passes, with what was checked', () => {
    const report = describeResult({ ...jsr, result: result('published') })
    expect(report.level).toBe('info')
    expect(report.message).toContain(
      '3 checks of https://jsr.io/@cerberus/tokens/2.1.0_meta.json in 1m 30s',
    )
  })

  test('a failed publish step only warns when the version is there', () => {
    const published = { result: result('published'), publishFailed: true }
    const onJsr = describeResult({ ...jsr, ...published })
    expect(onJsr.level).toBe('warning')
    expect(onJsr.message).toContain('provenance')
    const onNpm = describeResult({ ...npm, ...published })
    expect(onNpm.level).toBe('warning')
    expect(onNpm.message).toContain('already there')
  })

  test.each([true, false])(
    'a missing version fails, and says how to recover (publish failed: %p)',
    (publishFailed) => {
      const report = describeResult({
        ...jsr,
        result: result('absent'),
        publishFailed,
        runId: '123',
      })
      expect(report.level).toBe('error')
      expect(report.title).toBe('@cerberus/tokens@2.1.0 is not on jsr.io')
      expect(report.message).toContain('gh run rerun 123 --failed')
      expect(report.message).toContain(
        publishFailed ? 'step ("deno publish") failed' : 'reported no error',
      )
    },
  )

  test('a registry that never answered fails, without calling it missing', () => {
    const report = describeResult({ ...jsr, result: result('unknown') })
    expect(report.level).toBe('error')
    expect(report.title).toStartWith("Couldn't check")
    expect(report.message).toContain('HTTP 502')
    expect(report.message).toContain('may be published')
    expect(report.message).toContain('Re-run failed jobs')
  })

  test('annotations are escaped', () => {
    expect(
      annotation({ level: 'error', title: 'a: b, c', message: '5%\nnext: x' }),
    ).toBe('::error title=a%3A b%2C c::5%25%0Anext: x')
  })

  test('durations are readable', () => {
    expect([0, 59_000, 60_000, 754_000].map(duration)).toEqual([
      '0s',
      '59s',
      '1m',
      '12m 34s',
    ])
  })
})

describe('the script', () => {
  const run = (...args: string[]) =>
    Bun.spawnSync(['bun', 'scripts/src/verify-published/index.mjs', ...args], {
      cwd: ROOT,
      env: process.env,
    })

  test.each([
    [['jsr'], 'Usage'],
    [['nmp', 'tokens'], 'Unknown registry'],
    [['jsr', 'tokens', '--timeout', 'soon'], 'number of seconds'],
  ])('%j fails before it asks a registry', (args, message) => {
    const { exitCode, stderr } = run(...args)
    expect(exitCode).not.toBe(0)
    expect(stderr.toString()).toContain(message)
  })
})
