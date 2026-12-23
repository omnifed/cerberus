/** The code of a spot, for the cards and the agent: a few lines, or a diff. */
import { structuredPatch } from 'diff'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { withoutTodo, type Site } from './sites'

export interface CodeLine {
  /** 1-based, in the file it's from; null between two parts. */
  number: number | null
  text: string
  kind: 'same' | 'add' | 'remove' | 'target'
}

const read = (cwd: string, file: string) =>
  readFileSync(path.resolve(cwd, file), 'utf8')

/** Lines around `line`, which is marked. */
export function codeAround(
  source: string,
  line: number,
  around = 3,
): CodeLine[] {
  const lines = source.split('\n')
  const from = Math.max(1, line - around)
  const to = Math.min(lines.length, line + around)
  return dedent(
    Array.from({ length: to - from + 1 }, (_, i) => ({
      number: from + i,
      text: lines[from + i - 1],
      kind: from + i === line ? 'target' : 'same',
    })),
  )
}

/** A spot's code, without its TODO comment. The numbers are the file's. */
export function siteCode(cwd: string, site: Site, around = 3): CodeLine[] {
  const source = withoutTodo(read(cwd, site.file), site)
  return codeAround(source, Math.max(1, site.line - 1), around).map((line) => ({
    ...line,
    number: inFile(line.number, site),
  }))
}

/** A line number of the source without the TODO, in the file that has it. */
const inFile = (number: number | null, site: Site) =>
  number !== null && number >= site.commentLine ? number + 1 : number

/** What a fix changes, without the TODO comment that goes with it. */
export function fixDiff(
  cwd: string,
  site: Site,
  fixed: string,
  context = 2,
): CodeLine[] {
  const before = withoutTodo(read(cwd, site.file), site)
  return diffLines(before, fixed, context, (number) => inFile(number, site))
}

/** What a change to a file with no TODO does. */
export const changeDiff = (
  cwd: string,
  file: string,
  fixed: string,
  context = 2,
): CodeLine[] => diffLines(read(cwd, file), fixed, context, (number) => number)

function diffLines(
  before: string,
  fixed: string,
  context: number,
  oldNumber: (number: number) => number | null,
): CodeLine[] {
  const patch = structuredPatch('a', 'b', before, fixed, '', '', { context })
  return dedent(
    patch.hunks.flatMap((hunk, i): CodeLine[] => {
      let old = hunk.oldStart
      let next = hunk.newStart
      const lines = hunk.lines.flatMap((line): CodeLine[] => {
        const text = line.slice(1)
        if (line.startsWith('\\')) return []
        if (line.startsWith('-')) {
          return [{ number: oldNumber(old++), text, kind: 'remove' }]
        }
        if (line.startsWith('+')) return [{ number: next++, text, kind: 'add' }]
        old++
        return [{ number: next++, text, kind: 'same' }]
      })
      return i ? [{ number: null, text: '', kind: 'same' }, ...lines] : lines
    }),
  )
}

/** The `-` and `+` lines of a fix, for the agent's text. */
export const oneLineDiff = (cwd: string, site: Site, fixed: string) =>
  changed(fixDiff(cwd, site, fixed, 0))

export const sourceDiff = (cwd: string, file: string, fixed: string) =>
  changed(changeDiff(cwd, file, fixed, 0))

const changed = (lines: CodeLine[]) =>
  lines
    .filter((line) => line.kind === 'add' || line.kind === 'remove')
    .map((line) => `${line.kind === 'add' ? '+' : '-'} ${line.text}`)

/** Drops the indentation every line shares: a card is narrow. */
function dedent(lines: CodeLine[]): CodeLine[] {
  const indents = lines
    .filter((line) => line.text.trim())
    .map((line) => /^\s*/.exec(line.text)?.[0].length ?? 0)
  const shared = indents.length ? Math.min(...indents) : 0
  return lines.map((line) => ({
    ...line,
    text: line.text.slice(shared).replaceAll('\t', '  ').trimEnd(),
  }))
}
