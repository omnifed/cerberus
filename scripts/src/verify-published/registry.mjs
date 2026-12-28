// Asks a registry whether one exact version is there. "absent" is the
// registry's own 404. Anything else that isn't the version (a timeout, a 5xx,
// an unexpected body) is "unknown", because it doesn't say either way.

const REGISTRIES = {
  jsr: {
    host: 'jsr.io',
    manifest: 'deno.json',
    command: 'deno publish',
    // The file Deno reads to install this version. The package's meta.json is
    // cached for hours, and these 404s aren't cached.
    url: (name, version) => `https://jsr.io/${name}/${version}_meta.json`,
    page: (name, version) => `https://jsr.io/${name}@${version}`,
    isVersion: (body) => typeof body?.manifest === 'object',
  },
  npm: {
    host: 'registry.npmjs.org',
    manifest: 'package.json',
    command: 'pnpm publish',
    url: (name, version) => `https://registry.npmjs.org/${name}/${version}`,
    page: (name, version) =>
      `https://www.npmjs.com/package/${name}/v/${version}`,
    isVersion: (body, version) => body?.version === version,
  },
}

export function registryFor(name) {
  const registry = REGISTRIES[name]
  if (!registry) {
    throw new Error(
      `Unknown registry "${name}". Use one of: ${Object.keys(REGISTRIES).join(', ')}.`,
    )
  }
  return registry
}

/** @returns {Promise<{ status: 'published' | 'absent' | 'unknown', detail: string }>} */
export async function lookUp({
  registry,
  name,
  version,
  fetch = globalThis.fetch,
  requestTimeoutMs = 15_000,
}) {
  const { isVersion, url } = registryFor(registry)
  try {
    const response = await fetch(url(name, version), {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(requestTimeoutMs),
    })
    if (response.status === 404) return { status: 'absent', detail: 'HTTP 404' }
    if (!response.ok) {
      return { status: 'unknown', detail: `HTTP ${response.status}` }
    }
    const body = await response.json().catch(() => null)
    return isVersion(body, version)
      ? { status: 'published', detail: `HTTP ${response.status}` }
      : { status: 'unknown', detail: 'an unexpected response body' }
  } catch (error) {
    return { status: 'unknown', detail: error?.message || String(error) }
  }
}

/**
 * @typedef {{ status: string, detail: string, attempts: number, elapsedMs: number, waitMs: number }} Attempt
 */

/**
 * Looks the version up until it's published or the time is up. The last lookup
 * is always at the deadline.
 */
export async function waitForVersion({
  timeoutMs,
  now = Date.now,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  onAttempt = (/** @type {Attempt} */ _attempt) => {},
  ...target
}) {
  const start = now()
  let delay = 5_000
  for (let attempts = 1; ; attempts++) {
    const result = await lookUp(target)
    const elapsedMs = now() - start
    const left = timeoutMs - elapsedMs
    const done = result.status === 'published' || left <= 0
    const waitMs = done ? 0 : Math.min(delay, left)
    onAttempt({ ...result, attempts, elapsedMs, waitMs })
    if (done) return { ...result, attempts, elapsedMs }
    await sleep(waitMs)
    delay = Math.min(delay * 2, 30_000)
  }
}
