#!/usr/bin/env bun
// Fails unless the version a publish job just released is on its registry. The
// publish steps in release.yml may fail (a known JSR provenance error, a
// version that is already there), so this check decides whether the job passes.
// It only reads from the registry.
//
//   bun ./scripts/src/verify-published/index.mjs <jsr|npm> <package folder>
//     [--version <version>]  default: the one in deno.json or package.json
//     [--timeout <seconds>]  default: 900, or 180 if the publish step failed
//
// PUBLISH_OUTCOME is the outcome of the publish step ("success", "failure").

import { appendFileSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { registryFor, waitForVersion } from './registry.mjs'
import { annotation, describeResult, duration } from './report.mjs'

const root = resolve(import.meta.dirname, '../../..')

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { version: { type: 'string' }, timeout: { type: 'string' } },
})
const [registry, folder] = positionals
if (!registry || !folder || positionals.length > 2) {
  throw new Error('Usage: verify-published <jsr|npm> <package folder>')
}

const { host, manifest, page } = registryFor(registry)
const pkg = JSON.parse(
  readFileSync(join(root, 'packages', folder, manifest), 'utf8'),
)
const { name } = pkg
const version = values.version ?? pkg.version
if (!name || !version) {
  throw new Error(`packages/${folder}/${manifest} needs a name and a version`)
}

const publishFailed = process.env.PUBLISH_OUTCOME === 'failure'
// npm has taken several minutes to show a new version. After a failed publish
// there is usually nothing to wait for.
const timeoutMs = Number(values.timeout ?? (publishFailed ? 180 : 900)) * 1000
if (!Number.isFinite(timeoutMs) || timeoutMs < 0) {
  throw new Error(`--timeout must be a number of seconds: ${values.timeout}`)
}

console.log(
  `Looking for ${name}@${version} on ${host}, for up to ${duration(timeoutMs)}.`,
)
const result = await waitForVersion({
  registry,
  name,
  version,
  timeoutMs,
  onAttempt: ({ attempts, status, detail, waitMs }) =>
    console.log(
      `  Check ${attempts}: ${status} (${detail})` +
        (waitMs ? `, next in ${duration(waitMs)}` : ''),
    ),
})

const report = describeResult({
  registry,
  name,
  version,
  result,
  publishFailed,
  runId: process.env.GITHUB_RUN_ID,
})
console.log(
  process.env.GITHUB_ACTIONS && report.level !== 'info'
    ? annotation(report)
    : `${report.title}. ${report.message}`,
)
if (process.env.GITHUB_STEP_SUMMARY) {
  const icon = { info: '✅', warning: '⚠️', error: '❌' }[report.level]
  const link =
    result.status === 'published' ? ` [Open it](${page(name, version)}).` : ''
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `${icon} **${report.title}**\n\n${report.message}${link}\n`,
  )
}
if (report.level === 'error') process.exitCode = 1
