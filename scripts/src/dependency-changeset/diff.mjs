// Pure helpers for dependency-changeset (no I/O, unit tested in
// tests/scripts/dependency-changeset.test.ts).

/**
 * Resolve a `catalog:` specifier against pnpm-workspace.yaml. `catalog:` and
 * `catalog:default` read the top-level `catalog`; `catalog:<name>` reads
 * `catalogs.<name>`. Anything else is returned as is.
 */
export function resolveSpecifier(name, specifier, workspace = {}) {
  if (!specifier.startsWith('catalog:')) return specifier
  const catalog = specifier.slice('catalog:'.length)
  const entries =
    catalog === '' || catalog === 'default'
      ? (workspace.catalog ?? workspace.catalogs?.default)
      : workspace.catalogs?.[catalog]
  return entries?.[name] ?? specifier
}

/**
 * The runtime dependencies a published package ships, with catalogs resolved.
 * Private packages and `workspace:` links (Changesets bumps those itself)
 * are left out.
 */
export function runtimeDependencies(pkg, workspace) {
  if (pkg.private) return {}
  const deps = {}
  for (const [name, spec] of Object.entries(pkg.dependencies ?? {})) {
    if (spec.startsWith('workspace:')) continue
    deps[name] = resolveSpecifier(name, spec, workspace)
  }
  return deps
}

/** Added, removed and changed runtime dependencies between two snapshots. */
export function diffDependencies(before = {}, after = {}) {
  const changes = []
  for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[name] === after[name]) continue
    changes.push({ name, from: before[name] ?? null, to: after[name] ?? null })
  }
  return changes.sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * Compare packages at two points. `before` and `after` are
 * `{ workspace, packages: { [name]: packageJson } }`. Returns
 * `{ [packageName]: changes[] }` for published packages that changed.
 */
export function dependencyChanges(before, after) {
  const result = {}
  for (const [name, pkg] of Object.entries(after.packages)) {
    if (pkg.private) continue
    const old = before.packages[name]
    // A package that didn't exist at the last release has no baseline.
    if (!old) continue
    const changes = diffDependencies(
      runtimeDependencies(old, before.workspace),
      runtimeDependencies(pkg, after.workspace),
    )
    if (changes.length) result[name] = changes
  }
  return result
}

const describe = ({ name, from, to }) =>
  from === null
    ? `Add \`${name}\` \`${to}\`.`
    : to === null
      ? `Remove \`${name}\`.`
      : `Update \`${name}\` from \`${from}\` to \`${to}\`.`

/** A patch changeset for the changes, or null when there are none. */
export function changesetMarkdown(changes, sinceTag) {
  const names = Object.keys(changes).sort()
  if (!names.length) return null
  const lines = new Set(names.flatMap((n) => changes[n].map(describe)))
  return [
    '---',
    ...names.map((n) => `'${n}': patch`),
    '---',
    '',
    `Dependency updates since ${sinceTag}:`,
    '',
    ...[...lines].sort().map((l) => `- ${l}`),
    '',
  ].join('\n')
}
