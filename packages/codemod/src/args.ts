/**
 * Command-line arguments: `cerberus-codemod <transform> [paths...] [options]`.
 */
import { parseArgs } from 'node:util'
import { AGENT_IDS, parseAgents, type AgentId } from './skill'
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
  /** Write the migration skill after a run that writes the changes. */
  skill: boolean
  /** The agents to write the skill for (`--agents`); else the defaults. */
  agents?: AgentId[]
}

export type ParsedArgs =
  | { kind: 'run'; options: CliOptions }
  | { kind: 'skill'; agents?: AgentId[] }
  | { kind: 'finish'; agents?: AgentId[]; report?: string }
  | { kind: 'check'; report?: string }
  | { kind: 'choices' }
  /** `-` reads the choices from stdin. */
  | { kind: 'choices-add'; file: string }
  | { kind: 'choices-answer'; id: string; option: string }
  | { kind: 'help' }
  | { kind: 'version' }
  | { kind: 'error'; message: string }

export function usage(): string {
  const width = Math.max(
    ...[...TRANSFORMS.keys(), 'choices answer'].map((name) => name.length),
  )
  const transforms = Object.entries(TRANSFORM_GROUPS).flatMap(
    ([group, list]) => [
      `  ${group.padEnd(width)}  Run every ${group} transform in order`,
      ...list.map((t) => `  ${t.name.padEnd(width)}  ${t.description}`),
    ],
  )
  return [
    'Usage: cerberus-codemod <transform> [paths...] [options]',
    '       cerberus-codemod finish [--agents <list>] [--report <file>]',
    '       cerberus-codemod check',
    '       cerberus-codemod choices',
    '       cerberus-codemod skill [--agents <list>]',
    '',
    'Moves a Cerberus v1 (1.9.x) app to v2. Paths default to the current folder.',
    '',
    'Transforms:',
    ...transforms,
    '',
    'Commands:',
    `  ${'finish'.padEnd(width)}  After a run: upgrade the packages, then finish with Claude Code or by hand`,
    `  ${'check'.padEnd(width)}  List what is left: TODOs with suggestions, and type errors v1 didn't have`,
    `  ${'choices'.padEnd(width)}  Choose how things look in v2, with a before and after`,
    `  ${'choices add'.padEnd(width)}  For agents: add choices from a JSON file, or - for stdin`,
    `  ${'choices answer'.padEnd(width)}  Answer one without the screen: choices answer <id> <option or skip>`,
    `  ${'skill'.padEnd(width)}  Add the agent skill that finishes the migration`,
    '',
    'Options:',
    '  --dry-run            Print the diff and the report without writing anything',
    '  --force              Run even when the git tree has uncommitted changes',
    '  --transforms <list>  With a group, run only these (e.g. imports,styling)',
    '  -y, --yes            Skip the prompts',
    '  --plain              Plain output with no animation',
    '  --report <file>      Write a JSON report to <file>',
    '  --skill              Also add the agent skill that finishes the migration',
    `  --agents <list>      Where the skill goes: ${AGENT_IDS.join(', ')}`,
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
        skill: { type: 'boolean', default: false },
        agents: { type: 'string' },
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

  let agents: AgentId[] | undefined
  if (values.agents !== undefined) {
    const parsedAgents = parseAgents(values.agents)
    if (typeof parsedAgents === 'string') {
      return { kind: 'error', message: parsedAgents }
    }
    agents = parsedAgents
  }

  if (target === 'choices') {
    const [action, ...rest] = paths
    if (!action) return { kind: 'choices' }
    if (action === 'add' && rest.length === 1) {
      return { kind: 'choices-add', file: rest[0] }
    }
    if (action === 'answer' && rest.length === 2) {
      return { kind: 'choices-answer', id: rest[0], option: rest[1] }
    }
    return {
      kind: 'error',
      message:
        'Use choices, choices add <file>, or choices answer <id> <option>.',
    }
  }

  if (target === 'skill' || target === 'finish' || target === 'check') {
    if (paths.length) {
      return { kind: 'error', message: `${target} takes no paths.` }
    }
    if (target !== 'skill') {
      if (values.report === '') {
        return { kind: 'error', message: '--report needs a file name.' }
      }
      if (target === 'check') return { kind: 'check', report: values.report }
      return { kind: 'finish', agents, report: values.report }
    }
    return { kind: 'skill', agents }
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
      skill: values.skill,
      agents,
    },
  }
}
