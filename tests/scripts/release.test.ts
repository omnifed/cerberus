/**
 * The npm packages the release pipeline publishes: `npmPackages` (canary,
 * `publish-canary.mjs`) and the hand-written `npm-publish-<name>` jobs in
 * `release.yml` (stable) must list the same packages, and every
 * `@cerberus-design/*` workspace must be in both.
 */
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { npmPackages } from 'scripts/src/versions.mjs'

const ROOT = path.resolve(import.meta.dir, '../..')

interface Step {
  run?: string
  'working-directory'?: string
}
interface Job {
  if?: string
  needs?: string | string[]
  steps: Step[]
}

const workflow = Bun.YAML.parse(
  readFileSync(path.join(ROOT, '.github/workflows/release.yml'), 'utf8'),
) as { jobs: Record<string, Job> }

const STABLE =
  "contains(github.event.head_commit.message, 'chore(release): version packages')"

/** The `@cerberus-design/*` workspaces, by folder name. */
function npmWorkspaces(): string[] {
  return readdirSync(path.join(ROOT, 'packages'), { withFileTypes: true })
    .filter((dir) => dir.isDirectory())
    .flatMap((dir) => {
      try {
        const pkg = JSON.parse(
          readFileSync(
            path.join(ROOT, 'packages', dir.name, 'package.json'),
            'utf8',
          ),
        )
        return pkg.name.startsWith('@cerberus-design/') && !pkg.private
          ? [dir.name]
          : []
      } catch {
        return []
      }
    })
}

const publishJobs = () =>
  Object.keys(workflow.jobs)
    .filter((name) => name.startsWith('npm-publish-'))
    .map((name) => name.slice('npm-publish-'.length))

describe('npm release', () => {
  test('every @cerberus-design package is published as a canary', () => {
    expect([...npmPackages].sort()).toEqual(npmWorkspaces().sort())
  })

  test('every canary package has a stable publish job', () => {
    expect(publishJobs().sort()).toEqual([...npmPackages].sort())
  })

  test.each([...npmPackages])(
    'npm-publish-%s builds and publishes with pnpm from its folder',
    (name) => {
      const job = workflow.jobs[`npm-publish-${name}`]
      expect(job.if).toContain(STABLE)
      const publish = job.steps.find((step) => step.run?.includes('publish'))
      expect(publish?.['working-directory']).toBe(`./packages/${name}`)
      // npm publish ignores publishConfig (bin, main, exports)
      expect(publish?.run).toMatch(/\bpnpm publish --tag latest\b/)
      expect(publish?.run).not.toMatch(/(^|[^p])npm publish/)
      const runs = job.steps.map((step) => step.run ?? '')
      const build = runs.findIndex((run) => /\bbuild\b/.test(run))
      expect(build).toBeGreaterThanOrEqual(0)
      expect(build).toBeLessThanOrEqual(runs.indexOf(publish?.run ?? ''))
    },
  )

  test('the release tag waits for every npm publish', () => {
    const needs = workflow.jobs['create-release-tag'].needs as string[]
    const npm = publishJobs().map((name) => `npm-publish-${name}`)
    // A job another listed job needs is covered by it
    const covered = new Set(
      needs.flatMap((job) => [job, ...[workflow.jobs[job].needs ?? []].flat()]),
    )
    expect(npm.filter((job) => !covered.has(job))).toEqual([])
  })

  test('the codemod is built from the root before pnpm publish', () => {
    const runs = workflow.jobs['npm-publish-codemod'].steps.map(
      (step) => step.run,
    )
    expect(runs).toContain('pnpm --filter @cerberus-design/codemod build')
  })
})
