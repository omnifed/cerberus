'use client'

import type { PropsWithChildren } from 'react'
import { Finder, type FinderEntry } from './finder.client'

const isCode = (query: string) => /[{},;]|import/.test(query)

/** The v1 names in the first column of a component's tables. */
function v1Names(element: HTMLElement): string {
  return [...element.querySelectorAll('td:first-child code')]
    .map((code) => code.textContent)
    .join(' ')
}

/** Matches a name, or every Cerberus name in pasted code. */
function search(query: string, entries: Map<string, FinderEntry>): string[] {
  const all = [...entries]
  if (!query) return all.map(([id]) => id)

  if (!isCode(query)) {
    const text = query.toLowerCase()
    return all
      .filter(([, { name, element }]) =>
        `${name} ${v1Names(element)}`.toLowerCase().includes(text),
      )
      .map(([id]) => id)
  }

  const words = query.replace(/from\s*['"].*$/gm, '').match(/[A-Z]\w+/g) ?? []
  return all
    .filter(([, { name, element }]) => {
      const names = new Set(v1Names(element).split(/\W+/))
      return words.some(
        (word) =>
          word === name ||
          names.has(word) ||
          // `DialogTrigger` is Dialog's, `Tablet` isn't Table's
          (word.startsWith(name) && /[A-Z]/.test(word[name.length])),
      )
    })
    .map(([id]) => id)
}

function status(query: string, found: number, total: number): string {
  if (!query) return `${total} components changed.`
  if (!found) return ''
  return isCode(query)
    ? `Your import uses ${found} of the ${total} that changed.`
    : `Showing ${found} of the ${total} that changed.`
}

export function ComponentFinder(props: PropsWithChildren) {
  return (
    <Finder
      empty="No component matches. Its part names follow the pattern in step 5. Check steps 6 and 7 too."
      label="Find your components"
      placeholder="Dialog, or paste an import from your code"
      search={search}
      status={status}
    >
      {props.children}
    </Finder>
  )
}
