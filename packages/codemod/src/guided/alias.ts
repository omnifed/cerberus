/**
 * The `styled-system/*` path alias (guide §3). Cerberus v2 imports
 * `styled-system/*` from its own files, so TypeScript has to resolve that
 * name to the app's generated folder.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import type { Look } from './behavior'

const KEY = 'styled-system/*'

/** Comments blanked out, at the same length, so offsets still match. */
function withoutComments(json: string): string {
  let out = ''
  let i = 0
  while (i < json.length) {
    const start = i
    const two = json.slice(i, i + 2)
    if (json[i] === '"') {
      i++
      while (i < json.length && json[i] !== '"') i += json[i] === '\\' ? 2 : 1
      i++
      out += json.slice(start, i)
    } else if (two === '//' || two === '/*') {
      const end =
        two === '//' ? json.indexOf('\n', i) : json.indexOf('*/', i + 2)
      i = end < 0 ? json.length : two === '//' ? end : end + 2
      out += json.slice(start, i).replace(/[^\n]/g, ' ')
    } else {
      out += json[i++]
    }
  }
  return out
}

/** Where the object that `key` holds starts, just after its `{`. */
function objectStart(json: string, key: string): number | null {
  const match = new RegExp(`"${key}"\\s*:\\s*\\{`).exec(json)
  return match ? match.index + match[0].length : null
}

export type AliasEdit =
  | { source: string }
  /** It's there already. */
  | { found: true }
  /** Not safe to edit: a person adds it. */
  | { unsure: string }

/** Add the alias to a tsconfig, keeping its comments and layout. */
export function addAlias(source: string, folder: string): AliasEdit {
  const json = withoutComments(source)
  if (json.includes(`"${KEY}"`)) return { found: true }
  const options = objectStart(json, 'compilerOptions')
  if (options === null) return { unsure: 'it has no compilerOptions' }
  if (/"baseUrl"\s*:/.test(json)) return { unsure: 'it sets baseUrl' }
  const paths = objectStart(json, 'paths')
  // `paths` replaces the ones it extends: adding it would drop those
  if (paths === null && /"extends"\s*:/.test(json)) {
    return { unsure: 'it extends another config that may set paths' }
  }
  const at = paths ?? options
  const line = source.slice(0, at).split('\n').at(-1) ?? ''
  const outer = /^\s*/.exec(line)?.[0] ?? ''
  const step = /^(\t| +)"/m.exec(source)?.[1] ?? '  '
  const inner = outer + step
  const entry = `"${KEY}": ["./${folder}/*"]`
  const text =
    paths === null ? `"paths": {\n${inner}${step}${entry}\n${inner}}` : entry
  const empty = /^\s*\}/.exec(json.slice(at))
  const rest = source.slice(at)
  return {
    source: `${source.slice(0, at)}\n${inner}${text}${empty ? `\n${outer}` : ','}${
      empty
        ? rest.trimStart()
        : /^\s*\n/.test(rest)
          ? rest
          : `\n${inner}${rest.trimStart()}`
    }`,
  }
}

const configs = (cwd: string, name: RegExp) =>
  readdirSync(cwd).filter((file) => name.test(file))

/** The folder Panda writes, from the app's config. */
export function styledSystemFolder(cwd: string): string {
  const [config] = configs(cwd, /^panda\.config\.[cm]?[jt]s$/)
  const outdir =
    config &&
    /\boutdir\s*:\s*['"`]([^'"`]+)['"`]/.exec(
      readFileSync(path.join(cwd, config), 'utf8'),
    )?.[1]
  return (outdir || 'styled-system').replace(/^\.\//, '').replace(/\/$/, '')
}

/** What to look at when the alias, or a bundler's copy of it, isn't there. */
export function aliasLooks(cwd: string, unsure?: string): Look[] {
  const looks: Look[] = []
  if (unsure) {
    looks.push({
      file: 'tsconfig.json',
      line: 1,
      title: 'The styled-system path alias',
      text: `Point "styled-system/*" at your styled-system folder in compilerOptions.paths. The codemod left it: ${unsure}.`,
    })
  }
  const [bundler] = configs(cwd, /^(?:next|vite)\.config\.[cm]?[jt]s$/)
  if (
    bundler &&
    !readFileSync(path.join(cwd, bundler), 'utf8').includes('styled-system')
  ) {
    looks.push({
      file: bundler,
      line: 1,
      title: 'The bundler’s styled-system alias',
      text: 'If your build can’t resolve styled-system from a Cerberus file, add an alias here too. The migration guide’s §3 has the code.',
    })
  }
  return looks
}

export const tsconfigOf = (cwd: string): string | null => {
  const file = path.join(cwd, 'tsconfig.json')
  return existsSync(file) ? file : null
}
