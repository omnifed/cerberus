/**
 * What to do after the codemod: the parts of the migration guide it leaves to
 * a person. The plain summary prints them and the report lists them.
 */
import { guide } from './guide'
import { AGENT_PROMPT } from './skill'
import {
  majorOf,
  NPM_PACKAGES,
  registryName,
  upgradable,
  type Dependency,
  type PackageManager,
  type Project,
} from './packages'
import type { Edit } from './types'
import { packageVersion } from './version'

export interface NextStep {
  /** Stable, for tools that read the report: `install`, `aliases`… */
  id: string
  title: string
  /** A command to run, when there is one. */
  command?: string
  /** A snippet to add, when there is one. It can span lines. */
  snippet?: string
  url: string
  /** Set when `finish` has done the step: an agent skips it. */
  done?: boolean
}

/** A prerelease version: `2.1.0-next.1797870361697.2fdc1d9`. */
export function isPrerelease(version: string): boolean {
  return /^\d+\.\d+\.\d+-/.test(version)
}

/**
 * The range the install step sets for Cerberus packages: at least the
 * codemod's own version (its fixes can need what that release added), or
 * exactly it when it is a canary. A prerelease never matches `^2`,
 * and a canary publishes every Cerberus package, npm and JSR, at one version
 * (scripts/src/bump-versions.mjs), so the codemod's version names them all.
 */
export function cerberusRange(version: string = packageVersion()): string {
  return isPrerelease(version) ? version : `^${version}`
}

/** The install command when the codemod finds no project. */
export function installCommand(range = cerberusRange()): string {
  return `npm install @cerberus-design/react@${range} && npm install -D @pandacss/dev@^2`
}

/** The install command for a stable codemod that finds no project. */
export const INSTALL_COMMAND = installCommand()

/**
 * pnpm 10+ holds back packages published less than `minimumReleaseAge` ago
 * (one day by default from pnpm 11), and a canary is always newer than that.
 * These let every Cerberus package past it: the npm packages, and the JSR
 * packages under their npm names (`npm:@jsr/cerberus__<name>`). pnpm 10 applies
 * no exclude pattern to a `jsr:` spec, not even `'*'`, so on pnpm a canary's
 * install step names the JSR packages that way (`upgradeSpec`'s `jsrAsNpm`).
 */
export const RELEASE_AGE_SNIPPET = `minimumReleaseAgeExclude:
  - '@cerberus-design/*'
  - '@jsr/cerberus__*'`

/**
 * Panda v2 depends on `@parcel/watcher`, and pnpm runs its build script only
 * once it is allowed: pnpm 11 and newer fail the install until then (an app's
 * existing `allowBuilds` doesn't list it), and pnpm 10 skips it with a
 * warning. pnpm 10.34, 11 and 12 all read `allowBuilds`.
 */
export const ALLOW_BUILDS_SNIPPET = `allowBuilds:
  '@parcel/watcher': true`

const BUILDS_NOTE =
  'Panda v2 adds @parcel/watcher, whose build script pnpm blocks until allowBuilds allows it'

const releaseAgeNote = (version: string) =>
  `${version} is a canary, and pnpm holds back packages published in the last day (minimumReleaseAge)`

const JSR_NOTE =
  'pnpm 10 ignores minimumReleaseAgeExclude for jsr: specs, so the JSR packages install under their npm names (npm:@jsr/…)'

const INSTALL_TITLE =
  'Upgrade the packages (Panda CSS v2 needs Node 22 or newer).'

const ADD: Record<PackageManager, string> = {
  npm: 'npm install',
  pnpm: 'pnpm add',
  yarn: 'yarn add',
  bun: 'bun add',
}

const NOT_A_REGISTRY = /^(?:workspace|file|link|portal):/

/** `npm:<package>@<range>` or `jsr:<package>@<range>` at a new range. */
function atRange(spec: string | null, range: string): string | null {
  const alias = /^(npm|jsr):((?:@[^/@]+\/)?[^@]+)@/.exec(spec ?? '')
  if (alias) return `${alias[1]}:${alias[2]}@${range}`
  if (spec?.startsWith('jsr:')) return `jsr:${range}`
  return null
}

/**
 * The v2 spec for a dependency, under the name the project installs it as:
 * an alias stays an alias, a JSR package stays on JSR, and React, Data Grid
 * and Signals move to npm (where v2 is) whatever v1 came from. With
 * `jsrAsNpm`, a `jsr:` spec of a Cerberus JSR package becomes its npm name
 * on JSR's npm registry: `npm:@jsr/cerberus__panda-preset@<range>`.
 */
export function upgradeSpec(
  dep: Dependency,
  range = '^2',
  options: { jsrAsNpm?: boolean } = {},
): string {
  const id = dep.cerberus
  if (id && (NPM_PACKAGES as readonly string[]).includes(id)) {
    const name = registryName(id)
    return dep.name === name ? range : `npm:${name}@${range}`
  }
  if (id && options.jsrAsNpm && isJsrSpec(dep)) {
    return `npm:@jsr/cerberus__${id}@${range}`
  }
  return atRange(dep.resolved, range) ?? range
}

const isJsrSpec = (dep: Dependency) => Boolean(dep.resolved?.startsWith('jsr:'))

/** What the install step upgrades: Cerberus, and every Panda package. */
function upgrades(project: Project): Dependency[] {
  const list = project.dependencies.filter(
    (dep) => upgradable(dep) && !NOT_A_REGISTRY.test(dep.resolved ?? ''),
  )
  const has = (test: (dep: Dependency) => boolean) =>
    project.dependencies.some(test)
  const missing = (name: string, field: Dependency['field']): Dependency => ({
    name,
    field,
    spec: '',
    resolved: null,
    package: name,
    version: null,
    major: null,
    cerberus: name === '@cerberus-design/react' ? 'react' : null,
  })
  if (!has((dep) => dep.cerberus !== null)) {
    list.unshift(missing('@cerberus-design/react', 'dependencies'))
  }
  if (!has((dep) => dep.name === '@pandacss/dev')) {
    list.push(missing('@pandacss/dev', 'devDependencies'))
  }
  return list
}

const yamlKey = (name: string) => (/^[\w-]+$/.test(name) ? name : `'${name}'`)

/** The catalog entries to set, as the catalog file writes them. */
function catalogSnippet(
  format: 'yaml' | 'json',
  catalogs: Map<string, Dependency[]>,
  specOf: (dep: Dependency) => string,
): string {
  const entries = (deps: Dependency[]) =>
    Object.fromEntries(deps.map((dep) => [dep.name, specOf(dep)]))
  const named = [...catalogs].filter(([name]) => name !== 'default')
  const fallback = catalogs.get('default')
  if (format === 'json') {
    return JSON.stringify(
      {
        ...(fallback ? { catalog: entries(fallback) } : {}),
        ...(named.length
          ? {
              catalogs: Object.fromEntries(
                named.map(([name, deps]) => [name, entries(deps)]),
              ),
            }
          : {}),
      },
      null,
      2,
    )
  }
  const lines: string[] = []
  const list = (deps: Dependency[], indent: string) => {
    for (const dep of deps) {
      lines.push(`${indent}${yamlKey(dep.name)}: ${specOf(dep)}`)
    }
  }
  if (fallback) {
    lines.push('catalog:')
    list(fallback, '  ')
  }
  if (named.length) {
    lines.push('catalogs:')
    for (const [name, deps] of named) {
      lines.push(`  ${yamlKey(name)}:`)
      list(deps, '    ')
    }
  }
  return lines.join('\n')
}

/**
 * Whether the project is on v2 already: every Cerberus and Panda package it
 * installs from a registry asks for v2 or newer, and has it in
 * `node_modules` when `readProject` read that. Unknown versions say no.
 */
export function onV2(project: Project): boolean {
  return upgrades(project).every((dep) => {
    if (!dep.spec || (dep.major ?? 0) < 2) return false
    return dep.installed === undefined || (majorOf(dep.installed) ?? 0) >= 2
  })
}

/**
 * The install step for a project: its package manager, every Cerberus and
 * Panda package it has under the name it installs it as, and the catalog
 * entries to update for those that come from a catalog. On pnpm it adds the
 * `allowBuilds` entry Panda v2 needs. A canary codemod (`version` is a
 * prerelease) pins Cerberus to its own version, and on pnpm adds the
 * `minimumReleaseAgeExclude` entries that let the canary install and names
 * the JSR packages by their npm names, which those entries cover on pnpm 10.
 */
/**
 * What the install changes, as data: the package manager, the catalog entries
 * to set (by catalog), the packages to add directly, and the pnpm settings it
 * needs. `installStep` words it; `finish` applies it.
 */
export interface InstallChanges {
  manager: PackageManager
  /** `allowBuilds` for `@parcel/watcher` (pnpm). */
  allowBuilds: boolean
  /** `minimumReleaseAgeExclude` for the Cerberus packages (pnpm, canary). */
  releaseAge: boolean
  /** Whether a JSR package moved to its npm name (`npm:@jsr/…`). */
  renamesJsr: boolean
  /** The catalog file, relative to the project, when entries are set there. */
  catalogFile: string | null
  catalogFormat: 'yaml' | 'json' | null
  /** Catalog name (`default`) → the entries to set. */
  catalogs: Map<string, Array<{ name: string; spec: string }>>
  /** `<name>@<spec>` to add as dependencies and devDependencies. */
  direct: { prod: string[]; dev: string[] }
}

export function installChanges(
  project: Project,
  version: string = packageVersion(),
): InstallChanges {
  const range = cerberusRange(version)
  const manager = project.packageManager
  const pnpm = manager === 'pnpm'
  const releaseAge = pnpm && isPrerelease(version)
  const specOf = (dep: Dependency) =>
    dep.cerberus
      ? upgradeSpec(dep, range, { jsrAsNpm: releaseAge })
      : upgradeSpec(dep, '^2')
  const list = upgrades(project)
  const catalogs = new Map<string, Array<{ name: string; spec: string }>>()
  const direct = { prod: [] as string[], dev: [] as string[] }
  for (const dep of list) {
    if (dep.catalog !== undefined && project.catalogs) {
      const entries = catalogs.get(dep.catalog) ?? []
      entries.push({ name: dep.name, spec: specOf(dep) })
      catalogs.set(dep.catalog, entries)
    } else {
      const into = dep.field === 'devDependencies' ? direct.dev : direct.prod
      into.push(`${dep.name}@${specOf(dep)}`)
    }
  }
  return {
    manager,
    allowBuilds: pnpm,
    releaseAge,
    renamesJsr:
      releaseAge &&
      list.some((dep) => isJsrSpec(dep) && specOf(dep).startsWith('npm:@jsr/')),
    catalogFile:
      catalogs.size && project.catalogs ? project.catalogs.file : null,
    catalogFormat:
      catalogs.size && project.catalogs ? project.catalogs.format : null,
    catalogs,
    direct,
  }
}

/** The commands that install the changes: adds, else a plain install. */
export function installCommands(changes: InstallChanges): string[][] {
  const add = ADD[changes.manager].split(' ')
  const commands = [
    ...(changes.direct.prod.length ? [[...add, ...changes.direct.prod]] : []),
    ...(changes.direct.dev.length
      ? [[...add, '-D', ...changes.direct.dev]]
      : []),
  ]
  return commands.length ? commands : [[changes.manager, 'install']]
}

/** The command that runs `panda codegen --clean` with the project's package manager. */
export function codegenCommand(manager: PackageManager): string[] {
  const panda = ['panda', 'codegen', '--clean']
  if (manager === 'pnpm') return ['pnpm', 'exec', ...panda]
  if (manager === 'yarn') return ['yarn', ...panda]
  if (manager === 'bun') return ['bunx', ...panda]
  return ['npx', ...panda]
}

export function installStep(
  project?: Project | null,
  version: string = packageVersion(),
): Pick<NextStep, 'title' | 'command' | 'snippet'> {
  const range = cerberusRange(version)
  if (!project) return { title: INSTALL_TITLE, command: installCommand(range) }
  const manager = project.packageManager
  const pnpm = manager === 'pnpm'
  const releaseAge = pnpm && isPrerelease(version)
  const specOf = (dep: Dependency) =>
    dep.cerberus
      ? upgradeSpec(dep, range, { jsrAsNpm: releaseAge })
      : upgradeSpec(dep, '^2')
  const list = upgrades(project)
  const renamesJsr =
    releaseAge &&
    list.some((dep) => isJsrSpec(dep) && specOf(dep).startsWith('npm:@jsr/'))
  const settings = [
    ...(releaseAge ? [RELEASE_AGE_SNIPPET] : []),
    ...(pnpm ? [ALLOW_BUILDS_SNIPPET] : []),
  ].join('\n')
  const reasons = [
    ...(pnpm ? [BUILDS_NOTE] : []),
    ...(releaseAge ? [releaseAgeNote(version)] : []),
  ].join('; ')
  const settingKeys = releaseAge
    ? 'allowBuilds and minimumReleaseAgeExclude'
    : 'allowBuilds'
  const jsrNote = renamesJsr ? ` ${JSR_NOTE}.` : ''
  const catalogs = new Map<string, Dependency[]>()
  const direct = { prod: [] as string[], dev: [] as string[] }
  for (const dep of list) {
    if (dep.catalog !== undefined && project.catalogs) {
      catalogs.set(dep.catalog, [...(catalogs.get(dep.catalog) ?? []), dep])
    } else {
      const list = dep.field === 'devDependencies' ? direct.dev : direct.prod
      list.push(`${dep.name}@${specOf(dep)}`)
    }
  }
  const commands = [
    ...(direct.prod.length ? [`${ADD[manager]} ${direct.prod.join(' ')}`] : []),
    ...(direct.dev.length
      ? [`${ADD[manager]} -D ${direct.dev.join(' ')}`]
      : []),
  ]
  if (!catalogs.size || !project.catalogs) {
    return pnpm
      ? {
          title: `${INSTALL_TITLE} First add these settings to pnpm-workspace.yaml at your workspace root (create the file if there's none), merged into any ${settingKeys} it already has. ${capitalize(reasons)}.${jsrNote}`,
          command: commands.join(' && '),
          snippet: settings,
        }
      : { title: INSTALL_TITLE, command: commands.join(' && ') }
  }
  const names = [...catalogs.keys()].map((name) =>
    name === 'default' ? 'the default catalog' : `the ${name} catalog`,
  )
  const file = project.catalogs.file
  const where =
    names.length === 1
      ? names[0]
      : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
  const snippet = catalogSnippet(project.catalogs.format, catalogs, specOf)
  const title = `Upgrade the packages (Panda CSS v2 needs Node 22 or newer): set these entries in ${where} in ${file}, then install.`
  return {
    title: pnpm
      ? `${title} Merge the ${settingKeys} entries into any the file already has. ${capitalize(reasons)}.${jsrNote}`
      : title,
    command: commands.length ? commands.join(' && ') : `${manager} install`,
    snippet: settings ? `${snippet}\n${settings}` : snippet,
  }
}

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

/** The codemod docs' section on finishing with an agent. */
export const AGENT_DOCS =
  'https://cerberus.digitalu.design/docs/get-started/codemod#finish-the-migration'

/** The command that does the hand-off, at this exact codemod version. */
export function finishCommand(version: string = packageVersion()): string {
  return `npx @cerberus-design/codemod@${version} finish`
}

/** The command that writes the migration skill, at this exact codemod version. */
export function skillCommand(version: string = packageVersion()): string {
  return `npx @cerberus-design/codemod@${version} skill`
}

export const ALIAS_SNIPPET =
  '"paths": { "styled-system/*": ["./styled-system/*"] }'

/** How many paths into `styled-system` the run moved from `.mjs` to `.js`. */
export function rewrittenPaths(edits: readonly Edit[]): number {
  return edits.filter(
    (edit) => edit.transform === 'v2/styling' && /\.mjs$/.test(edit.from),
  ).length
}

export function nextSteps(options: {
  dryRun: boolean
  /** How many MDX files import Cerberus (the codemod doesn't read MDX). */
  unscanned?: number
  /**
   * How many `styled-system` paths the run moved to `.js` (`rewrittenPaths`).
   * They resolve only once codegen has written the `.js` files.
   */
  paths?: number
  /**
   * The project at the working directory (`RunResult.project`): the install
   * step names its package manager, packages and catalogs.
   */
  project?: Project | null
  /**
   * The codemod's version (default: this package's). A prerelease pins the
   * install step to it.
   */
  version?: string
  /**
   * How many edits the run made, or would make in a dry run. A run with none
   * on a project already on v2 (`onV2`) leaves out the install and path alias
   * steps: a second run after the migration has nothing to upgrade.
   */
  edits?: number
  /**
   * Whether the changes were written (`false` when a file couldn't be). The
   * agent step needs them: an unwritten run has nothing to finish yet.
   */
  written?: boolean
}): NextStep[] {
  const mdx = options.unscanned ?? 0
  const paths = options.paths ?? 0
  const upgraded =
    options.edits === 0 && Boolean(options.project && onV2(options.project))
  return [
    options.dryRun
      ? {
          id: 'write',
          title: 'Run again without --dry-run to write the changes.',
          url: guide('checklist'),
        }
      : {
          id: 'format',
          title:
            'Run your formatter: the codemod keeps your formatting but does not format.',
          url: guide('checklist'),
        },
    // An agent with the migration skill does every step after this one
    ...(options.dryRun || upgraded || options.written === false
      ? []
      : [
          {
            id: 'agent',
            title: `Finish with Claude Code or by hand: this upgrades the packages, fixes the TODOs with one right answer, and takes you through the choices with before and after previews. Without a terminal, it prints the prompt for your agent ("${AGENT_PROMPT}").`,
            command: finishCommand(options.version),
            url: AGENT_DOCS,
          },
        ]),
    ...(upgraded
      ? []
      : [
          {
            id: 'install',
            ...installStep(options.project, options.version),
            url: guide('1-upgrade-the-packages'),
          },
        ]),
    {
      id: 'codegen',
      title: paths
        ? `Regenerate styled-system before you start the app: the ${paths === 1 ? 'path' : `${paths} paths`} the codemod moved to styled-system .js files resolve only after this.`
        : 'Regenerate styled-system.',
      command: 'npx panda codegen --clean',
      url: guide('2-update-your-panda-config'),
    },
    ...(upgraded
      ? []
      : [
          {
            id: 'aliases',
            title:
              'Point styled-system/* at your styled-system folder in tsconfig.json compilerOptions.',
            snippet: ALIAS_SNIPPET,
            url: guide('3-update-path-aliases'),
          },
        ]),
    {
      id: 'decisions',
      title:
        'Run tsc, then work through the TODO(cerberus-v2) comments ("Needs a decision").',
      command: 'npx tsc --noEmit',
      url: guide('5-component-namespaces'),
    },
    ...(mdx
      ? [
          {
            id: 'mdx',
            title: `Migrate ${mdx === 1 ? 'the MDX file that imports' : `the ${mdx} MDX files that import`} Cerberus by hand: the codemod doesn't read MDX.`,
            url: guide('checklist'),
          },
        ]
      : []),
    {
      id: 'changed-behavior',
      title:
        'Check §6 Changed behavior: tsc cannot find these, so search your code for each one.',
      url: guide('6-changed-behavior'),
    },
    {
      id: 'build',
      title:
        "Run your app's build. The codemod doesn't: it can find problems that tsc can't.",
      ...(options.project?.build ? { command: options.project.build } : {}),
      url: guide('checklist'),
    },
  ]
}
