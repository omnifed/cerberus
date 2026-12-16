/**
 * Command-line arguments: `cerberus-codemod <transform> [paths...] [options]`.
 */
import { parseArgs } from 'node:util'
import { TRANSFORM_GROUPS, TRANSFORMS } from './transforms/index'
import type { Transform } from './types'

export interface CliOptions {
  /** The transforms to run, in order. */
  transforms: Transform[]
  /** What the user asked for: `v2` or `v2/imports`. */
  target: string
  /** Whether `--transforms` picked them (the TUI then skips its checklist). */
  picked: boolean
  /** Files and folders to scan, as given. */
  paths: string[]
  dryRun: boolean
  force: boolean
  yes: boolean
  plain: boolean
  /** Where to write the JSON report. */
  report?: string
}

export type ParsedArgs =
  | { kind: 'run'; options: CliOptions }
  | { kind: 'help' }
  | { kind: 'version' }
  | { kind: 'error'; message: string }

export function usage(): string {
  const width = Math.max(...[...TRANSFORMS.keys()].map((name) => name.length))
  const transforms = Object.entries(TRANSFORM_GROUPS).flatMap(
    ([group, list]) => [
      `  ${group.padEnd(width)}  Run every ${group} transform in order`,
      ...list.map((t) => `  ${t.name.padEnd(width)}  ${t.description}`),
    ],
  )
  return [
    'Usage: cerberus-codemod <transform> [paths...] [options]',
    '',
    'Moves a Cerberus v1 (1.9.x) app to v2. Paths default to the current folder.',
    '',
    'Transforms:',
    ...transforms,
    '',
    'Options:',
    '  --dry-run            Print the diff and the report without writing anything',
    '  --force              Run even when the git tree has uncommitted changes',
    '  --transforms <list>  With a group, run only these (e.g. imports,styling)',
    '  -y, --yes            Skip the prompts',
    '  --plain              Plain output with no animation',
    '  --report <file>      Write a JSON report to <file>',
    '  -h, --help           Show this help',
    '  -v, --version        Show the version',
    '',
    'Example:',
    '  npx @cerberus-design/codemod@2 v2 ./src --dry-run',
  ].join('\n')
}

/** Resolve `--transforms imports,v2/styling` against a group. */
function pickTransforms(group: string, list: string): Transform[] | string {
  const available = TRANSFORM_GROUPS[group]
  const names = list
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => (name.includes('/') ? name : `${group}/${name}`))
  if (names.length === 0) return '--transforms needs at least one name.'
  const unknown = names.filter(
    (name) => !available.some((t) => t.name === name),
  )
  if (unknown.length) {
    return `Unknown transform: ${unknown.join(', ')}. ${group} has ${available
      .map((t) => t.name)
      .join(', ')}.`
  }
  // Keep the group's order, whatever order they were given in
  return available.filter((t) => names.includes(t.name))
}

export function parseCliArgs(argv: string[]): ParsedArgs {
  let parsed
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      strict: true,
      options: {
        'dry-run': { type: 'boolean', default: false },
        force: { type: 'boolean', default: false },
        transforms: { type: 'string' },
        yes: { type: 'boolean', short: 'y', default: false },
        plain: { type: 'boolean', default: false },
        report: { type: 'string' },
        help: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', short: 'v', default: false },
      },
    })
  } catch (error) {
    return { kind: 'error', message: (error as Error).message }
  }
  const { values, positionals } = parsed
  if (values.help) return { kind: 'help' }
  if (values.version) return { kind: 'version' }

  const [target, ...paths] = positionals
  if (!target) {
    return { kind: 'error', message: 'Name a transform to run, such as v2.' }
  }

  let transforms: Transform[]
  if (TRANSFORM_GROUPS[target]) {
    const picked = values.transforms
      ? pickTransforms(target, values.transforms)
      : TRANSFORM_GROUPS[target]
    if (typeof picked === 'string') return { kind: 'error', message: picked }
    transforms = picked
  } else if (TRANSFORMS.has(target)) {
    if (values.transforms) {
      return {
        kind: 'error',
        message: `--transforms picks from a group. Run ${target.split('/')[0]} --transforms …, or ${target} alone.`,
      }
    }
    transforms = [TRANSFORMS.get(target) as Transform]
  } else {
    return {
      kind: 'error',
      message: `Unknown transform: ${target}. Use ${[
        ...Object.keys(TRANSFORM_GROUPS),
        ...TRANSFORMS.keys(),
      ].join(', ')}.`,
    }
  }

  if (values.report === '') {
    return { kind: 'error', message: '--report needs a file name.' }
  }

  return {
    kind: 'run',
    options: {
      transforms,
      target,
      picked: values.transforms !== undefined,
      paths: paths.length ? paths : ['.'],
      dryRun: values['dry-run'],
      force: values.force,
      yes: values.yes,
      plain: values.plain,
      report: values.report,
    },
  }
}
