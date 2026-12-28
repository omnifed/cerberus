/**
 * Works out which CSS rule wins for an element, as a browser does. The DOM the
 * tests run in doesn't compute Panda's CSS, and checking that a selector exists
 * can't show that a later or more specific rule beats it.
 *
 * It covers what Panda's `tokens` and `utilities` layers use: specificity,
 * `@scope`, order, inheritance, `var()` and `prefers-color-scheme`. Values that no rule
 * sets are `undefined`.
 */

export type ColorScheme = 'light' | 'dark'

interface Rule {
  selectors: { text: string; specificity: number }[]
  declarations: [property: string, value: string][]
  media: string[]
  scope?: { root: string; limit: string }
}

/** How well a rule matches. The higher specificity wins, then the nearer scope. */
interface Match {
  specificity: number
  /** Steps up to the scope's root, or `Infinity` for an unscoped rule. */
  distance: number
}

type Values = ReadonlyMap<string, string>

export interface Cascade {
  /** The declared value that wins on the element itself. */
  declared: (element: Element, property: string) => string | undefined
  /** Every custom property on the element, inherited ones included. */
  variables: (element: Element) => Values
}

/** Reads one layer of the CSS that `panda cssgen` writes. */
export function createCascade(
  css: string,
  layer: string,
  scheme: ColorScheme,
): Cascade {
  const rules = parse(css, layer).filter(({ media }) =>
    media.every((query) => query === `(prefers-color-scheme: ${scheme})`),
  )

  function winners(element: Element): Values {
    const won = new Map<string, Match & { value: string }>()
    for (const rule of rules) {
      const match = matchRule(element, rule)
      if (!match) continue
      for (const [property, value] of rule.declarations) {
        const best = won.get(property)
        // The rules are in order, so a later one wins a tie
        if (!best || !isBetter(best, match))
          won.set(property, { value, ...match })
      }
    }
    return new Map([...won].map(([property, { value }]) => [property, value]))
  }

  function variables(element: Element): Values {
    const inherited = element.parentElement
      ? variables(element.parentElement)
      : new Map<string, string>()
    const own = winners(element)
    const values = new Map(inherited)
    // A `var()` is replaced where it's declared, and the result is inherited
    const resolve = (value: string): string =>
      value.replace(/var\((--[\w-]+)\)/g, (_, name: string) =>
        own.has(name)
          ? resolve(own.get(name) as string)
          : (inherited.get(name) ?? ''),
      )
    for (const [name, value] of own) {
      if (name.startsWith('--')) values.set(name, resolve(value))
    }
    return values
  }

  return {
    declared: (element, property) => winners(element).get(property),
    variables,
  }
}

function isBetter(a: Match, b: Match): boolean {
  return a.specificity === b.specificity
    ? a.distance < b.distance
    : a.specificity > b.specificity
}

function matchRule(element: Element, rule: Rule): Match | undefined {
  let best: Match | undefined
  for (const { root, distance } of scopeRoots(element, rule.scope)) {
    for (const { text, specificity } of rule.selectors) {
      const match = { specificity, distance }
      if (matches(element, text, root) && !(best && isBetter(best, match))) {
        best = match
      }
    }
  }
  return best
}

/** The roots whose scope the element is in: from the root, down to the limit. */
function scopeRoots(
  element: Element,
  scope: Rule['scope'],
): { root?: Element; distance: number }[] {
  if (!scope) return [{ distance: Infinity }]

  const roots: { root: Element; distance: number }[] = []
  let up: Element | null = element
  for (let distance = 0; up && !up.matches(scope.limit); distance++) {
    if (up.matches(scope.root)) roots.push({ root: up, distance })
    up = up.parentElement
  }
  return roots
}

function parse(css: string, layer: string): Rule[] {
  const rules: Rule[] = []
  const parents: string[] = []
  let text = ''
  let declarations: Rule['declarations'] = []

  for (const char of css) {
    if (char === '{') {
      parents.push(text.trim())
      text = ''
      declarations = []
    } else if (char === ';') {
      const colon = text.indexOf(':')
      declarations.push([
        text.slice(0, colon).trim(),
        text.slice(colon + 1).trim(),
      ])
      text = ''
    } else if (char === '}') {
      const selector = parents.pop() as string
      const scope = parents
        .map((rule) => /^@scope \((.+)\) to \((.+)\)$/.exec(rule))
        .find(Boolean)
      const inLayer = parents[0] === `@layer ${layer}`
      if (inLayer && declarations.length > 0 && !selector.startsWith('@')) {
        rules.push({
          selectors: splitList(selector).map((item) => ({
            text: item,
            specificity: specificityOf(item),
          })),
          declarations,
          media: parents
            .slice(1)
            .filter((rule) => !rule.startsWith('@scope'))
            .map((rule) => rule.replace(/^@media /, '')),
          scope: scope ? { root: scope[1], limit: scope[2] } : undefined,
        })
      }
      text = ''
      declarations = []
    } else {
      text += char
    }
  }
  return rules
}

/**
 * `element.matches()` with a `:scope`. It handles `:is()`, `:where()` and
 * `:not()` itself, because happy-dom gets a descendant selector in them wrong.
 */
function matches(element: Element, selector: string, scope?: Element): boolean {
  if (!/:(is|where|not)\(|:scope/.test(selector))
    return element.matches(selector)

  const compounds = split(selector, ' ')
  if (compounds.some((compound) => /^[>+~]$/.test(compound))) {
    throw new Error(`Only descendant selectors are supported: ${selector}`)
  }
  const last = compounds.pop() as string
  if (!matchesCompound(element, last, scope)) return false
  if (compounds.length === 0) return true

  const ancestors = compounds.join(' ')
  for (let up = element.parentElement; up; up = up.parentElement) {
    if (matches(up, ancestors, scope)) return true
  }
  return false
}

function matchesCompound(
  element: Element,
  compound: string,
  scope?: Element,
): boolean {
  const call = /:(is|where|not)\(/.exec(compound)
  if (!call) {
    if (compound.includes(':scope')) {
      const rest = compound.replace(':scope', '')
      return element === scope && matchesCompound(element, rest, scope)
    }
    return compound === '' || element.matches(compound)
  }

  const start = call.index + call[0].length
  let end = start
  for (let depth = 1; depth > 0; end++) {
    if (compound[end] === '(') depth++
    if (compound[end] === ')') depth--
  }
  const some = splitList(compound.slice(start, end - 1)).some((item) =>
    matches(element, item, scope),
  )
  const rest = compound.slice(0, call.index) + compound.slice(end)
  return some === (call[1] !== 'not') && matchesCompound(element, rest, scope)
}

/** Splits a selector list at its commas. */
function splitList(list: string): string[] {
  return split(list, ',')
}

/** Splits at a character that isn't inside parentheses or brackets. */
function split(text: string, separator: string): string[] {
  const items = ['']
  let depth = 0
  for (const char of text) {
    if (char === '(' || char === '[') depth++
    if (char === ')' || char === ']') depth--
    if (char === separator && depth === 0) items.push('')
    else items[items.length - 1] += char
  }
  return items.map((item) => item.trim()).filter(Boolean)
}

/** The specificity as one number: ids, then classes, then elements. */
function specificityOf(selector: string): number {
  let total = 0
  let rest = selector
  // Innermost functions first: only `:is()` and `:not()` count, as their
  // most specific argument
  for (;;) {
    const call = /:([\w-]+)\(([^()]*)\)/.exec(rest)
    if (!call) break
    const [match, name, args] = call
    let weight = 0
    if (name === 'is' || name === 'not') {
      weight = Math.max(...splitList(args).map(specificityOf))
    } else if (name !== 'where') {
      weight = 1_000
    }
    // Keep the weight in place, for a function around this one
    rest = rest.replace(match, `{${weight}}`)
  }
  rest = rest.replace(/\{(\d+)\}/g, (_, weight: string) => {
    total += Number(weight)
    return ''
  })
  const take = (pattern: RegExp, weight: number): void => {
    rest = rest.replace(pattern, () => {
      total += weight
      return ' '
    })
  }
  take(/\[[^\]]*\]/g, 1_000)
  take(/#(?:\\.|[\w-])+/g, 1_000_000)
  take(/\.(?:\\.|[\w-])+/g, 1_000)
  take(/::[\w-]+/g, 1)
  take(/:[\w-]+/g, 1_000)
  take(/[a-z][\w-]*/gi, 1)
  return total
}
