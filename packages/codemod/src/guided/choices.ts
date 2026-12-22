/**
 * The choices file: what only a person can decide, written by the agent
 * (through `cerberus-codemod choices add`, which checks it) and answered on
 * the codemod's Choices screen. The agent never draws: it names a scene the
 * codemod can draw, or gives the code before and after.
 *
 * `choicesVersion` changes only when a field is removed or changes meaning.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { SCENES, type SceneId } from './scenes'

export const CHOICES_FILE = 'cerberus-v2-choices.json'
export const CHOICES_VERSION = 1

export interface ChoiceSite {
  /** Relative to the app, with `/` separators. */
  file: string
  /** 1-based. */
  line: number
  /** What the scene shows in place of its sample text: `{ "text": "New" }`. */
  values?: Record<string, string>
}

/** One exact replacement: `find` must be in the file exactly once. */
export interface ChoiceEdit {
  file: string
  find: string
  replace: string
}

export interface ChoiceOption {
  id: string
  label: string
  /** What it looks like and what it costs, in a sentence. */
  detail: string
  recommended?: boolean
  /** `codemod` applies `edits` right away; `agent` hands `note` to an agent. */
  apply: 'codemod' | 'agent'
  edits?: ChoiceEdit[]
  note?: string
  /** The scene's look it turns into; its own id by default. */
  look?: string
  /** The code with this option, when the preview is code. */
  after?: string
}

export type ChoicePreview =
  | { scene: SceneId }
  /** Code before; each option's `after` is the other half. */
  | { before: string; screen?: 'changes' | 'same' }

export interface Choice {
  id: string
  title: string
  why: string
  sites: ChoiceSite[]
  preview: ChoicePreview
  options: ChoiceOption[]
  /** An option's id, or null. */
  answer: string | null
  /**
   * `applied`: in the code. `agent`: answered, for an agent to apply.
   * `skipped`: left as it is, on purpose, for now.
   */
  status: 'open' | 'applied' | 'agent' | 'skipped'
}

export interface ChoicesFile {
  choicesVersion: typeof CHOICES_VERSION
  choices: Choice[]
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== ''

/** The longest a title can be: it's one line on the screen. */
const TITLE_MAX = 70

/**
 * Check one choice an agent wrote. Returns what to fix, in words the agent
 * can act on; an empty list means it's good.
 */
export function choiceProblems(value: unknown, cwd: string): string[] {
  if (!isObject(value)) return ['A choice must be a JSON object.']
  const problems: string[] = []
  const at = isText(value.id) ? `${value.id}: ` : ''
  const say = (text: string) => problems.push(`${at}${text}`)
  if (!isText(value.id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.id)) {
    say('id must be kebab-case, such as "tag-closable-palette".')
  }
  if (!isText(value.title)) say('title is missing.')
  else if (value.title.length > TITLE_MAX) {
    say(`title must be at most ${TITLE_MAX} characters.`)
  }
  if (!isText(value.why)) {
    say('why is missing: what v1 did, what v2 does, in two sentences.')
  }
  const fileProblem = (file: unknown): string | null => {
    if (!isText(file)) return 'needs a file.'
    const absolute = path.resolve(cwd, file)
    if (path.relative(cwd, absolute).startsWith('..')) {
      return `names a file outside the app: ${file}`
    }
    return existsSync(absolute)
      ? null
      : `names a file that isn't there: ${file}`
  }
  if (!Array.isArray(value.sites) || !value.sites.length) {
    say('sites must list at least one { "file", "line" }.')
  } else {
    for (const site of value.sites) {
      const problem = isObject(site)
        ? fileProblem(site.file)
        : 'must be an object.'
      if (problem) say(`a site ${problem}`)
      else if (!Number.isInteger(site.line) || site.line < 1) {
        say(`the site in ${site.file} needs a line number.`)
      }
    }
  }
  const { preview } = value
  const scenes = Object.keys(SCENES).join(', ')
  let code = false
  let looks: string[] | null = null
  if (isObject(preview) && 'scene' in preview) {
    if (!isText(preview.scene) || !(preview.scene in SCENES)) {
      say(
        `preview.scene must be one of ${scenes}, or give preview.before as code.`,
      )
    } else looks = Object.keys(SCENES[preview.scene as SceneId].looks)
  } else if (isObject(preview) && isText(preview.before)) {
    code = true
  } else {
    say(`preview must be { "scene": one of ${scenes} } or { "before": code }.`)
  }
  if (
    !Array.isArray(value.options) ||
    value.options.length < 2 ||
    value.options.length > 4
  ) {
    say('options must list 2 to 4 options (Skip is added for you).')
    return problems
  }
  const ids = new Set<unknown>()
  let recommended = 0
  for (const option of value.options) {
    if (!isObject(option) || !isText(option.id)) {
      say('every option needs an id.')
      continue
    }
    const name = `option ${option.id}`
    if (ids.has(option.id)) say(`${name} is there twice.`)
    ids.add(option.id)
    if (option.id === 'skip') say('leave Skip out: the screen adds it.')
    if (!isText(option.label)) say(`${name} needs a label.`)
    if (!isText(option.detail)) say(`${name} needs a detail.`)
    if (option.recommended) recommended++
    if (code && !isText(option.after)) {
      say(`${name} needs "after": its code, to show next to preview.before.`)
    }
    if (looks && !looks.includes(String(option.look ?? option.id))) {
      say(`${name} needs a look: one of ${looks.join(', ')}.`)
    }
    if (option.apply === 'agent') {
      if (!isText(option.note)) {
        say(`${name} needs a note: what the agent does when it's picked.`)
      }
    } else if (option.apply === 'codemod') {
      if (!Array.isArray(option.edits)) {
        say(`${name} needs edits ([] when it leaves the code as it is).`)
        continue
      }
      for (const edit of option.edits) {
        const problem = isObject(edit)
          ? fileProblem(edit.file)
          : 'must be an object.'
        if (problem) say(`an edit of ${name} ${problem}`)
        else if (!isText(edit.find) || typeof edit.replace !== 'string') {
          say(`an edit of ${name} needs find and replace.`)
        } else {
          const count = occurrences(
            readFileSync(path.resolve(cwd, edit.file as string), 'utf8'),
            edit.find,
          )
          if (count !== 1) {
            say(
              `an edit of ${name} matches ${count} places in ${edit.file}: find must match exactly one.`,
            )
          }
        }
      }
    } else say(`${name}: apply must be "codemod" or "agent".`)
  }
  if (recommended !== 1) say('exactly one option must be recommended.')
  return problems
}

export const occurrences = (text: string, find: string): number =>
  find ? text.split(find).length - 1 : 0

export function readChoices(cwd: string): Choice[] {
  const file = path.join(cwd, CHOICES_FILE)
  if (!existsSync(file)) return []
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as ChoicesFile
  if (parsed.choicesVersion !== CHOICES_VERSION) {
    throw new Error(
      `${CHOICES_FILE} is version ${parsed.choicesVersion}, and this codemod reads version ${CHOICES_VERSION}.`,
    )
  }
  return parsed.choices
}

export function writeChoices(cwd: string, choices: Choice[]): void {
  const content: ChoicesFile = { choicesVersion: CHOICES_VERSION, choices }
  writeFileSync(
    path.join(cwd, CHOICES_FILE),
    `${JSON.stringify(content, null, 2)}\n`,
  )
}

export type AddResult =
  | { added: number; total: number }
  | { problems: string[] }

/** Add choices from JSON text (one, or a list): all of them, or none. */
export function addChoices(cwd: string, json: string): AddResult {
  let value: unknown
  try {
    value = JSON.parse(json)
  } catch (error) {
    return { problems: [`That isn't JSON: ${(error as Error).message}`] }
  }
  const list = Array.isArray(value)
    ? value
    : isObject(value) && Array.isArray(value.choices)
      ? value.choices
      : [value]
  if (!list.length) return { problems: ['There are no choices in the list.'] }
  const problems = list.flatMap((choice) => choiceProblems(choice, cwd))
  if (problems.length) return { problems }
  const added = list.map((choice): Choice => ({
    ...(choice as Choice),
    // Recommended first: it's the one the screen opens on
    options: [...(choice as Choice).options].sort(
      (a, b) => Number(b.recommended ?? false) - Number(a.recommended ?? false),
    ),
    answer: null,
    status: 'open',
  }))
  const kept = readChoices(cwd).filter(
    (choice) => !added.some((next) => next.id === choice.id),
  )
  const choices = [...kept, ...added]
  writeChoices(cwd, choices)
  return { added: added.length, total: choices.length }
}
