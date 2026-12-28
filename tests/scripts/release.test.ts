/**
 * The packages the release pipeline publishes: `npmPackages` and `jsrPackages`
 * (canary, `publish-canary.mjs`) and the hand-written publish jobs in
 * `release.yml` (stable) must list the same packages, and every public
 * workspace must be in both.
 */
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { jsrPackages, npmPackages } from 'scripts/src/versions.mjs'

const ROOT = path.resolve(import.meta.dir, '../..')

interface Step {
  id?: string
  if?: string
  run?: string
  env?: Record<string, string>
  'continue-on-error'?: boolean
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

/** The public workspaces of an npm or JSR scope, by folder name. */
function workspaces(scope: string): string[] {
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
        return pkg.name.startsWith(`${scope}/`) && !pkg.private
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
    expect([...npmPackages].sort()).toEqual(
      workspaces('@cerberus-design').sort(),
    )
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

  test('the codemod is built from the root before pnpm publish', () => {
    const runs = workflow.jobs['npm-publish-codemod'].steps.map(
      (step) => step.run,
    )
    expect(runs).toContain('pnpm --filter @cerberus-design/codemod build')
  })
})

/** Each stable publish job, with the registry and the folder it publishes. */
const stableJobs = Object.entries(workflow.jobs)
  .filter(([name]) => /^(npm|jsr)-publish-/.test(name))
  .map(([name, job]) => {
    const index = job.steps.findIndex((step) =>
      /\b(pnpm|deno) publish\b/.test(step.run ?? ''),
    )
    return {
      name,
      job,
      registry: name.slice(0, 3),
      publish: job.steps[index],
      next: job.steps[index + 1],
      folder: job.steps[index]['working-directory']?.replace('./packages/', ''),
    }
  })

describe('stable release', () => {
  test('every JSR package is published, as a canary and as stable', () => {
    const stable = stableJobs
      .filter(({ registry }) => registry === 'jsr')
      .map(({ folder }) => folder)
    expect([...jsrPackages].sort()).toEqual(workspaces('@cerberus').sort())
    expect(stable.sort()).toEqual([...jsrPackages].sort())
  })

  test.each(stableJobs.map((job) => [job.name, job] as const))(
    '%s passes only when the version is on its registry',
    (_, { folder, job, next, publish, registry }) => {
      expect(job.if).toContain(STABLE)
      expect(publish.id).toBe('publish')
      expect(publish['continue-on-error']).toBe(true)
      expect(next.run).toBe(
        `bun ./scripts/src/verify-published/index.mjs ${registry} ${folder}`,
      )
      expect(next.env?.PUBLISH_OUTCOME).toBe('${{ steps.publish.outcome }}')
      // Nothing else may hide a failure
      expect(next.if).toBeUndefined()
      expect(job.steps.filter((step) => step['continue-on-error'])).toEqual([
        publish,
      ])
    },
  )

  test('the release tag waits for every publish job', () => {
    const { if: condition, needs } = workflow.jobs['create-release-tag']
    expect([needs ?? []].flat().sort()).toEqual(
      stableJobs.map(({ name }) => name).sort(),
    )
    // These would let it run after a failed job
    expect(condition).not.toMatch(/always\(|failure\(|cancelled\(/)
  })

  test('a package is published after the workspaces its source imports', () => {
    const ancestors = (name: string): string[] =>
      [workflow.jobs[name].needs ?? []]
        .flat()
        .flatMap((need) => [need, ...ancestors(need)])
    for (const { folder, name, registry } of stableJobs) {
      if (registry !== 'jsr') continue
      const { devDependencies } = JSON.parse(
        readFileSync(
          path.join(ROOT, `packages/${folder}/package.json`),
          'utf8',
        ),
      ) as { devDependencies?: Record<string, string> }
      const imported = Object.entries(devDependencies ?? {})
        .filter(([, range]) => range.startsWith('workspace:'))
        .map(([dependency]) => dependency.replace('@cerberus/', ''))
      const published = ancestors(name).map(
        (need) => stableJobs.find((job) => job.name === need)?.folder,
      )
      for (const dependency of imported) {
        expect(published).toContain(dependency)
      }
    }
  })
})
