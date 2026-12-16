import { spawnSync } from 'node:child_process'

export interface GitStatus {
  /** Whether `cwd` is inside a git work tree. */
  repository: boolean
  /** `git status --porcelain` lines: changed and untracked files. */
  changes: string[]
}

/** The state of the git work tree around `cwd`. */
export function gitStatus(cwd: string): GitStatus {
  const result = spawnSync('git', ['status', '--porcelain'], {
    cwd,
    encoding: 'utf8',
  })
  if (result.error || result.status !== 0) {
    return { repository: false, changes: [] }
  }
  return {
    repository: true,
    changes: result.stdout.split('\n').filter((line) => line.trim()),
  }
}

export interface GitHead {
  /** The branch name, or `HEAD` when detached. */
  branch: string
  /** The short commit hash, or `null` before the first commit. */
  commit: string | null
}

/** The checked-out branch and commit around `cwd`, or `null` outside git. */
export function gitHead(cwd: string): GitHead | null {
  const git = (...args: string[]) => {
    const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
    return result.error || result.status !== 0 ? null : result.stdout.trim()
  }
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD')
  if (branch === null) {
    // No commit yet: the branch exists only as a name in HEAD
    const unborn = git('symbolic-ref', '--short', 'HEAD')
    return unborn === null ? null : { branch: unborn, commit: null }
  }
  return { branch, commit: git('rev-parse', '--short', 'HEAD') }
}

/** The path of a `git status --porcelain` line, from the repository root. */
export function porcelainPath(line: string): string {
  const entry = line.slice(3)
  const target = entry.includes(' -> ') ? entry.split(' -> ')[1] : entry
  if (!target.startsWith('"')) return target
  try {
    return JSON.parse(target)
  } catch {
    // Octal escapes (non-ASCII names) aren't JSON: close enough to compare
    return target.slice(1, -1)
  }
}
