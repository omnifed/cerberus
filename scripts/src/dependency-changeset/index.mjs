#!/usr/bin/env bun
// Writes a patch changeset for runtime dependency updates since the last
// stable release, so bumps that land without one (Dependabot, catalog edits
// in pnpm-workspace.yaml) still reach the changelog. Runs before
// `changeset version` (`pnpm ci:version` and release.yml). The file is
// regenerated from scratch each run and consumed by `changeset version`.
//
//   bun ./scripts/src/dependency-changeset/index.mjs [--dry-run]

import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { parse } from 'yaml'
import { changesetMarkdown, dependencyChanges } from './diff.mjs'

const OUT = '.changeset/dependency-updates.md'

const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })

function lastStableTag() {
  return git(
    'describe',
    '--tags',
    '--abbrev=0',
    '--match',
    'v[0-9]*',
    '--exclude',
    '*-*',
  ).trim()
}

const packageDirs = () =>
  readdirSync('packages', { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => join('packages', d.name, 'package.json'))

function snapshot(read) {
  const packages = {}
  for (const path of packageDirs()) {
    const text = read(path)
    if (!text) continue
    const pkg = JSON.parse(text)
    packages[pkg.name] = pkg
  }
  return { workspace: parse(read('pnpm-workspace.yaml') ?? '') ?? {}, packages }
}

function readAt(tag) {
  return (path) => {
    try {
      return git('show', `${tag}:${path}`)
    } catch {
      return null
    }
  }
}

function readNow(path) {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return null
  }
}

const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean' } } })

const tag = lastStableTag()
const markdown = changesetMarkdown(
  dependencyChanges(snapshot(readAt(tag)), snapshot(readNow)),
  tag,
)

if (values['dry-run']) {
  console.log(markdown ?? `No runtime dependency changes since ${tag}.`)
} else if (markdown) {
  writeFileSync(OUT, markdown)
  console.log(`Wrote ${OUT} (changes since ${tag}).`)
} else {
  rmSync(OUT, { force: true })
  console.log(`No runtime dependency changes since ${tag}.`)
}
