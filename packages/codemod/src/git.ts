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
