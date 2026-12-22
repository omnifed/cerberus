/**
 * The project's own formatter, run on the files the migration changed. No
 * config, no formatter: the codemod never brings one.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { findGitRoot } from '../discover'

export interface Formatter {
  name: string
  /** The command, without the files. */
  argv: string[]
}

const FORMATTERS = [
  {
    name: 'Prettier',
    bin: 'prettier',
    args: ['--write', '--ignore-unknown', '--log-level', 'warn'],
    config: /^(?:\.prettierrc(?:\..+)?|prettier\.config\..+)$/,
    key: 'prettier',
  },
  {
    name: 'Biome',
    bin: 'biome',
    args: ['format', '--write', '--no-errors-on-unmatched'],
    config: /^\.?biome\.jsonc?$/,
  },
  {
    name: 'Oxfmt',
    bin: 'oxfmt',
    args: ['--no-error-on-unmatched-pattern'],
    config: /^(?:\.oxfmtrc\.jsonc?|oxfmt\.config\..+)$/,
  },
  {
    name: 'dprint',
    bin: 'dprint',
    args: ['fmt', '--allow-no-files'],
    config: /^\.?dprint\.jsonc?$/,
  },
] as const

/** Folders from `cwd` up to the repository's root. */
function foldersUp(cwd: string): string[] {
  const root = findGitRoot(cwd) ?? cwd
  const dirs = [path.resolve(cwd)]
  while (dirs.at(-1) !== root) {
    const parent = path.dirname(dirs.at(-1) as string)
    if (parent === dirs.at(-1)) break
    dirs.push(parent)
  }
  return dirs
}

/** The formatter whose config is nearest, when it's installed. */
export function findFormatter(cwd: string): Formatter | null {
  const dirs = foldersUp(cwd)
  for (const dir of dirs) {
    const names = readdirSync(dir)
    const manifest = path.join(dir, 'package.json')
    let keys: Record<string, unknown> = {}
    if (existsSync(manifest)) {
      try {
        keys = JSON.parse(readFileSync(manifest, 'utf8')) ?? {}
      } catch {
        // Not ours to report: the package manager will
      }
    }
    const found = FORMATTERS.find(
      (formatter) =>
        names.some((name) => formatter.config.test(name)) ||
        ('key' in formatter && formatter.key in keys),
    )
    if (!found) continue
    const suffix = process.platform === 'win32' ? '.cmd' : ''
    const bin = dirs
      .map((at) => path.join(at, 'node_modules/.bin', found.bin + suffix))
      .find((file) => existsSync(file))
    return bin ? { name: found.name, argv: [bin, ...found.args] } : null
  }
  return null
}

/** The commands for a list of files, split so no command line gets too long. */
export function formatCommands(
  formatter: Formatter,
  files: string[],
  size = 150,
): string[][] {
  const commands: string[][] = []
  for (let i = 0; i < files.length; i += size) {
    commands.push([...formatter.argv, ...files.slice(i, i + size)])
  }
  return commands
}
