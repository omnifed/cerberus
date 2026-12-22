/** The spots still open in the app: its TODO comments, read from the files. */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { TODO_TAG, findTodos, type FoundTodo } from '../todo'
import { withoutLine } from './source'

export interface Site extends FoundTodo {
  /** Relative to the app, with `/` separators. */
  file: string
}

/** The source without one TODO comment: the line it sits on. */
export const withoutTodo = (source: string, todo: FoundTodo): string =>
  withoutLine(source, todo.commentLine)

/** Every open TODO in the files, in file order. Unreadable files are left out. */
export function openSites(files: string[], cwd: string): Site[] {
  return files.flatMap((absolute) => {
    let source: string
    try {
      source = readFileSync(absolute, 'utf8')
    } catch {
      return []
    }
    if (!source.includes(TODO_TAG)) return []
    const file = path.relative(cwd, absolute).split(path.sep).join('/')
    return findTodos(source).map((todo) => ({ ...todo, file }))
  })
}
