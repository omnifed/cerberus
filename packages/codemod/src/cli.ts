/**
 * The `cerberus-codemod` command. `main` takes its environment as arguments
 * so tests can run it in-process.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { parseCliArgs, usage } from './args'
import { discoverFiles } from './discover'
import { gitStatus } from './git'
import { formatDiff, formatSummary } from './output/plain'
import { buildReport } from './report'
import { runTransforms } from './run'

export interface CliEnvironment {
  cwd: string
  env: Record<string, string | undefined>
  /** Whether stdout is a terminal. */
  isTTY: boolean
  stdout: (text: string) => void
  stderr: (text: string) => void
}

/** The package version, read the same way from `src` and `dist`. */
export function packageVersion(): string {
  const require = createRequire(import.meta.url)
  return (require('../package.json') as { version: string }).version
}

/**
 * Plain output with no animation: forced by `--plain`, and automatic when
 * stdout isn't a terminal or `CI` or `NO_COLOR` is set.
 */
export function usePlainOutput(
  plain: boolean,
  environment: Pick<CliEnvironment, 'env' | 'isTTY'>,
): boolean {
  const { env, isTTY } = environment
  return plain || !isTTY || Boolean(env.CI) || env.NO_COLOR !== undefined
}

const MAX_LISTED_CHANGES = 10

export async function main(
  argv: string[],
  environment: CliEnvironment,
): Promise<number> {
  const { cwd, stdout, stderr } = environment
  const parsed = parseCliArgs(argv)
  if (parsed.kind === 'help') {
    stdout(usage())
    return 0
  }
  if (parsed.kind === 'version') {
    stdout(packageVersion())
    return 0
  }
  if (parsed.kind === 'error') {
    stderr(`${parsed.message}\n\n${usage()}`)
    return 1
  }
  const { options } = parsed

  let files: string[]
  try {
    files = discoverFiles(options.paths, cwd)
  } catch (error) {
    stderr((error as Error).message)
    return 1
  }

  if (!options.dryRun) {
    const git = gitStatus(cwd)
    if (git.repository && git.changes.length && !options.force) {
      const listed = git.changes.slice(0, MAX_LISTED_CHANGES)
      const more = git.changes.length - listed.length
      stderr(
        [
          'The git tree has uncommitted changes. Commit or stash them first, so you can review and undo the codemod with git:',
          ...listed.map((line) => `  ${line}`),
          ...(more > 0 ? [`  …and ${more} more`] : []),
          '',
          'Run with --force to go ahead anyway, or --dry-run to only preview.',
        ].join('\n'),
      )
      return 1
    }
    if (!git.repository) {
      stderr(
        'Not a git repository: there is no git history to undo the changes with.',
      )
    }
  }

  // Every mode prints plain output until the interactive TUI lands; it will
  // take over when usePlainOutput() is false.
  const result = runTransforms({
    files,
    transforms: options.transforms,
    cwd,
    write: !options.dryRun,
  })

  if (options.dryRun && result.changed.length) stdout(formatDiff(result))
  stdout(formatSummary(result, options))

  if (options.report) {
    const file = path.resolve(cwd, options.report)
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(
      file,
      `${JSON.stringify(buildReport(result, options, packageVersion()), null, 2)}\n`,
    )
    stdout(`Report: ${path.relative(cwd, file) || file}`)
  }

  return result.errors.length ? 1 : 0
}
