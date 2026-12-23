'use client'

import { css } from '@/styled-system/css'
import { Box } from '@/styled-system/jsx'
import { Field, Input } from '@cerberus-design/react'
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { detailsStyles, Summary } from './details'

export interface FinderEntry {
  /** What a search matches: the entry's name. */
  name: string
  /** Facts to filter by, such as a rule's transform. */
  facts?: Record<string, string>
  element: HTMLDetailsElement
}

interface FinderContextValue {
  /** The entries to show, or null for all of them. */
  shown: ReadonlySet<string> | null
  register: (id: string, entry: FinderEntry) => () => void
}

const FinderContext = createContext<FinderContextValue | null>(null)

interface FinderProps {
  label: string
  placeholder: string
  /** The ids that match a search. */
  search: (query: string, entries: Map<string, FinderEntry>) => string[]
  /** What the line under the field says. */
  status: (query: string, found: number, total: number) => string
  /** Shown when nothing matches. */
  empty: ReactNode
  /** Under the field, such as filters. */
  filters?: ReactNode
  /** Under the list, until someone searches. */
  more?: ReactNode
  /** Changes when a filter does, to search again. */
  filterKey?: string
  children: ReactNode
}

/** A search field over a list of sections. Everything shows until you type. */
export function Finder(props: FinderProps) {
  const entries = useRef(new Map<string, FinderEntry>())
  const [query, setQuery] = useState('')
  const [total, setTotal] = useState(0)
  const [shown, setShown] = useState<ReadonlySet<string> | null>(null)
  const { search, filterKey } = props

  const [register] = useState(() => (id: string, entry: FinderEntry) => {
    entries.current.set(id, entry)
    setTotal(entries.current.size)
    return () => {
      entries.current.delete(id)
      setTotal(entries.current.size)
    }
  })

  function find(value: string) {
    setQuery(value)
    const text = value.trim()
    const found = search(text, entries.current)
    setShown(text || filterKey ? new Set(found) : null)
    if (text && found.length === 1) {
      const only = entries.current.get(found[0])
      if (only) only.element.open = true
    }
  }

  const findAgain = useRef(find)
  useEffect(() => {
    findAgain.current = find
  })
  useEffect(() => {
    if (filterKey !== undefined) findAgain.current(query)
    // Only when a filter changes: typing searches on its own
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey])

  const found = shown ? shown.size : total

  return (
    <Box mb="xl">
      <Field label={props.label}>
        <Input
          autoComplete="off"
          onChange={(event) => find(event.currentTarget.value)}
          placeholder={props.placeholder}
          spellCheck={false}
          value={query}
        />
      </Field>
      {props.filters}
      <Box
        aria-live="polite"
        color="page.text.100"
        fontSize="0.8125rem"
        minH="9"
        pb="md"
        pt="sm"
      >
        {total > 0 && props.status(query.trim(), found, total)}
      </Box>
      <FinderContext.Provider value={{ shown, register }}>
        {props.children}
      </FinderContext.Provider>
      {!query.trim() && props.more}
      {total > 0 && found === 0 && (
        <Box color="page.text.200" py="lg">
          {props.empty}
        </Box>
      )}
    </Box>
  )
}

const bodyStyles = css({ pb: 'lg', pt: 'xs' })

interface FinderItemProps {
  id: string
  name: string
  facts?: Record<string, string>
  summary: ReactNode
  className?: string
  /** Hidden until a search or "show all". */
  extra?: boolean
  children: ReactNode
}

export function FinderItem(props: FinderItemProps) {
  const finder = useContext(FinderContext)
  if (!finder) throw new Error('FinderItem needs a Finder around it')
  const { register, shown } = finder
  const { id, name, facts } = props
  const element = useRef<HTMLDetailsElement>(null)
  const factsKey = JSON.stringify(facts)

  useEffect(() => {
    if (!element.current) return
    return register(id, {
      name,
      facts: factsKey ? JSON.parse(factsKey) : undefined,
      element: element.current,
    })
  }, [register, id, name, factsKey])

  return (
    <details
      className={detailsStyles}
      hidden={shown ? !shown.has(id) : props.extra}
      id={id}
      ref={element}
    >
      <Summary>{props.summary}</Summary>
      <div className={props.className ?? bodyStyles}>{props.children}</div>
    </details>
  )
}
