/**
 * Runs transforms over files: each file is read once, passed through every
 * transform that accepts it, and written once when something changed.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Edit, Flag, Transform } from './types'

export interface FileResult {
  /** Relative to the working directory, with `/` separators. */
  file: string
  before: string
  after: string
  /** The transforms that changed it. */
  transforms: string[]
}

export interface FileError {
  file: string
  transform: string
  message: string
}

export interface TransformCount {
  files: number
  edits: number
  flags: number
}

export interface RunResult {
  /** How many files were read. */
  scanned: number
  /** The files that changed. */
  changed: FileResult[]
  edits: Edit[]
  flags: Flag[]
  errors: FileError[]
  /** Per transform, by name, in run order. */
  counts: Record<string, TransformCount>
}

export interface RunOptions {
  /** Absolute paths. */
  files: string[]
  transforms: Transform[]
  cwd: string
  /** Write the changed files. Off for `--dry-run`. */
  write: boolean
  onEdit?: (edit: Edit) => void
  onFlag?: (flag: Flag) => void
}

const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
]

/** Reads the nearest `package.json` above a file, once per folder. */
function dependencyReader() {
  const cache = new Map<string, Record<string, string>>()
  const read = (dir: string): Record<string, string> => {
    const cached = cache.get(dir)
    if (cached) return cached
    const file = path.join(dir, 'package.json')
    let result: Record<string, string>
    if (existsSync(file)) {
      try {
        const pkg = JSON.parse(readFileSync(file, 'utf8'))
        result = Object.assign(
          {},
          ...DEPENDENCY_FIELDS.map((field) => pkg[field] ?? {}),
        )
      } catch {
        result = {}
      }
    } else {
      const parent = path.dirname(dir)
      result = parent === dir ? {} : read(parent)
    }
    cache.set(dir, result)
    return result
  }
  return (file: string) => read(path.dirname(file))
}

export function runTransforms(options: RunOptions): RunResult {
  const { files, transforms, cwd, write } = options
  const dependencies = dependencyReader()
  const result: RunResult = {
    scanned: files.length,
    changed: [],
    edits: [],
    flags: [],
    errors: [],
    counts: Object.fromEntries(
      transforms.map((t) => [t.name, { files: 0, edits: 0, flags: 0 }]),
    ),
  }

  for (const absolute of files) {
    const file = path.relative(cwd, absolute).split(path.sep).join('/')
    const before = readFileSync(absolute, 'utf8')
    let source = before
    const changedBy: string[] = []
    for (const transform of transforms) {
      if (!transform.accepts(file)) continue
      const count = result.counts[transform.name]
      const seen = new Set<string>()
      try {
        const next = transform.apply(source, {
          file,
          edit(line, from, to) {
            const edit = { transform: transform.name, file, line, from, to }
            result.edits.push(edit)
            count.edits++
            options.onEdit?.(edit)
          },
          flag(line, message, url) {
            const key = `${line}\n${message}`
            if (seen.has(key)) return
            seen.add(key)
            const flag = { transform: transform.name, file, line, message, url }
            result.flags.push(flag)
            count.flags++
            options.onFlag?.(flag)
          },
          dependencies: () => dependencies(absolute),
        })
        if (next !== undefined && next !== source) {
          source = next
          changedBy.push(transform.name)
          count.files++
        }
      } catch (error) {
        result.errors.push({
          file,
          transform: transform.name,
          message: (error as Error).message.split('\n')[0],
        })
      }
    }
    if (source !== before) {
      result.changed.push({
        file,
        before,
        after: source,
        transforms: changedBy,
      })
      if (write) writeFileSync(absolute, source)
    }
  }
  return result
}
