/**
 * Static extraction from a Zag.js `connect` function. Each part's `get<Part>Props()`
 * returns one `normalize.<element>({ … })` object literal: its `"data-*"` keys are the
 * part's data attributes, and the key → handler maps inside it list the keys it handles.
 * Only literal patterns are read; anything else is left undescribed, never guessed.
 */
import { capitalize } from '../../core/naming'
import { findMatchingClose, scan } from '../parser/scan'
import type { DataAttributeSpec } from '../types'

export interface ConnectPart {
  /** `normalize.button(…)` → `button`: what the part renders */
  element: string
  dataAttributes: DataAttributeSpec[]
  /** Keys the part's key → handler maps dispatch on, in source order */
  keyboard: string[]
}

/** Body text of `name(…) { … }` (a method in an object literal), or null. */
function methodBody(src: string, name: string): string | null {
  const re = new RegExp(`\\b${name}\\s*\\([^)]*\\)\\s*\\{`)
  const m = re.exec(src)
  if (!m) return null
  const open = m.index + m[0].length - 1
  const close = findMatchingClose(src, open)
  return close === -1 ? null : src.slice(open + 1, close)
}

/** Body text of the object literal that starts at `src[openIdx]`. */
function objectBody(src: string, openIdx: number): string | null {
  const close = findMatchingClose(src, openIdx)
  return close === -1 ? null : src.slice(openIdx + 1, close)
}

const DATA_MEMBER = /^"(data-[a-z0-9-]+)"\s*:\s*([\s\S]+)$/
const TERNARY = /^[\s\S]+\?\s*"([^"]*)"\s*:\s*"([^"]*)"$/
const STRING = /^"([^"]*)"$/
const PROP_REF = /^prop\("([A-Za-z0-9_$]+)"\)$/
const OWN_PROP_REF = /^props\.([A-Za-z0-9_$]+)$/

function describeValue(name: string, expr: string): DataAttributeSpec {
  const value = expr.trim()
  if (/^dataAttr\(/.test(value)) return { name, presence: true }
  const ternary = TERNARY.exec(value)
  if (ternary) return { name, values: [ternary[1], ternary[2]] }
  const literal = STRING.exec(value)
  if (literal) return { name, values: [literal[1]] }
  const rootProp = PROP_REF.exec(value)
  if (rootProp) return { name, reflects: rootProp[1] }
  const ownProp = OWN_PROP_REF.exec(value)
  if (ownProp) return { name, reflects: ownProp[1] }
  return { name }
}

/**
 * Splits an object literal body on its top-level commas. Unlike `splitTopLevel` it
 * ignores `<`/`>`: handler bodies are plain JS, where `index < 0` is a comparison.
 */
function splitMembers(body: string): string[] {
  const members: string[] = []
  let start = 0
  scan(body, 0, (i, d) => {
    if (body[i] === ',' && d.brace === 0 && d.paren === 0 && d.bracket === 0) {
      members.push(body.slice(start, i).trim())
      start = i + 1
    }
  })
  const tail = body.slice(start).trim()
  if (tail) members.push(tail)
  return members
}

/** Member names of an object literal body: `ArrowDown() {…}` or `Home: fn` */
function memberNames(body: string): string[] {
  return splitMembers(body)
    .map((member) => /^(?:"([^"]+)"|([A-Za-z0-9_$]+))\s*[(:]/.exec(member))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => m[1] ?? m[2])
}

/** A subscript that looks the pressed key up: `[getEventKey(event)]`, `[event.key]`, `[key]` */
const KEY_LOOKUP = String.raw`\s*\[\s*(?:getEventKey\(|[^\]]*\bkey\b)`
const KEY_SUBSCRIPT = new RegExp(`^${KEY_LOOKUP}`)
const BINDING = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*$/

/**
 * The keys a part's handlers dispatch on. Zag writes a key → handler object literal and
 * looks the pressed key up in it; its builds have used each of these shapes:
 *
 *   const keyMap = { ArrowDown() {…} }; keyMap[getEventKey(event)]
 *   const exec = { ArrowDown() {…} }[getEventKey(event, { dir })]
 *   (0, { ArrowDown() {…} }[event.key])?.(event)
 *
 * So a map is any object literal subscripted by a key right after its `}`, or bound to
 * a name that is later subscripted by one. Other objects (`send({ … })`, a pointer
 * `offset`) are never looked up by key and so never read as keys.
 */
export function handledKeys(body: string): string[] {
  const keys = new Set<string>()
  scan(body, 0, (i) => {
    if (body[i] !== '{') return
    const close = findMatchingClose(body, i)
    if (close === -1) return
    const binding = BINDING.exec(body.slice(Math.max(0, i - 80), i))
    const isMap =
      KEY_SUBSCRIPT.test(body.slice(close + 1, close + 80)) ||
      (binding !== null &&
        new RegExp(`\\b${binding[1].replace(/\$/g, '\\$')}${KEY_LOOKUP}`).test(
          body.slice(close + 1),
        ))
    if (isMap) memberNames(body.slice(i + 1, close)).forEach((k) => keys.add(k))
  })
  return [...keys]
}

/**
 * Reads `get<Part>Props()` for one anatomy part (`itemTrigger` → `getItemTriggerProps`).
 * Returns null when the machine has no such method (e.g. Ark-only parts).
 */
export function extractConnectPart(
  connectSource: string,
  part: string,
): ConnectPart | null {
  const body = methodBody(connectSource, `get${capitalize(part)}Props`)
  if (!body) return null

  const normalize = /\bnormalize\.([A-Za-z]+)\(\s*\{/.exec(body)
  if (!normalize) return null
  const props = objectBody(body, normalize.index + normalize[0].length - 1)
  if (props === null) return null

  const dataAttributes = splitMembers(props)
    .map((member) => DATA_MEMBER.exec(member))
    .filter((m): m is RegExpExecArray => m !== null)
    .map(([, name, expr]) => describeValue(name, expr))

  return {
    element: normalize[1],
    dataAttributes,
    keyboard: handledKeys(body),
  }
}
