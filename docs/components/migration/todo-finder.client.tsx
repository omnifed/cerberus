'use client'

import { DECIDES } from '@/data/migration/parts'
import { css } from '@/styled-system/css'
import { HStack } from '@/styled-system/jsx'
import { Button, cerberus, Toggle } from '@cerberus-design/react'
import { useState, type ReactNode } from 'react'
import { Finder, type FinderEntry } from './finder.client'
import { WhoDot } from './who'

const TRANSFORMS = {
  'v2/imports': 'Imports',
  'v2/config': 'Config',
  'v2/styling': 'Styling',
  'v2/props': 'Props',
}

const chip = css({
  alignItems: 'center',
  border: '1px solid',
  borderColor: 'page.border.initial',
  color: 'page.text.initial',
  cursor: 'pointer',
  display: 'inline-flex',
  fontSize: '0.8125rem',
  gap: 'sm',
  minH: { base: '11', lg: '9' },
  px: '0.75rem',
  rounded: 'full',
  _hover: { borderColor: 'page.border.200' },
  _focusVisible: {
    outline: '3px solid',
    outlineColor: 'action.border.focus',
    outlineOffset: '2px',
  },
  '&[data-state=on]': {
    bgColor: 'action.navigation.initial/14',
    borderColor: 'action.navigation.initial',
    boxShadow: '0 0 0 1px token(colors.action.navigation.initial)',
  },
})

interface TodoFinderProps {
  rules: { transform: string; agent: string }[]
  children: ReactNode
}

export function TodoFinder(props: TodoFinderProps) {
  const [transform, setTransform] = useState('')
  const [agent, setAgent] = useState('')
  const [all, setAll] = useState(false)
  const filtered = Boolean(transform || agent)

  function search(query: string, entries: Map<string, FinderEntry>) {
    // A pasted comment ends in its rule id
    const pasted = [...query.matchAll(/\[([a-z0-9-]+)\]/g)].map(([, id]) => id)
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    return [...entries]
      .filter(([, { name, facts, element }]) => {
        if (transform && facts?.transform !== transform) return false
        if (agent && facts?.agent !== agent) return false
        if (pasted.length) return pasted.includes(name)
        const text = element.textContent.toLowerCase()
        return words.every((word) => text.includes(word))
      })
      .map(([id]) => id)
  }

  const count = (key: 'transform' | 'agent', value: string) =>
    props.rules.filter((rule) => rule[key] === value).length

  return (
    <Finder
      empty={
        <>
          No TODO matches. A comment that ends in <code>[unknown]</code> is from
          an old canary: do what its message says.
        </>
      }
      filterKey={all && !filtered ? 'all' : `${transform}${agent}`}
      filters={
        <HStack columnGap="lg" flexWrap="wrap" pt="md" rowGap="sm">
          <HStack flexWrap="wrap" gap="0.375rem">
            {Object.entries(TRANSFORMS).map(([value, label]) => (
              <Toggle.Root
                className={chip}
                key={value}
                onPressedChange={(on) => setTransform(on ? value : '')}
                pressed={transform === value}
              >
                {label}
                <Count>{count('transform', value)}</Count>
              </Toggle.Root>
            ))}
          </HStack>
          <HStack flexWrap="wrap" gap="0.375rem">
            {Object.entries(DECIDES).map(([value, { label, who }]) => (
              <Toggle.Root
                className={chip}
                key={value}
                onPressedChange={(on) => setAgent(on ? value : '')}
                pressed={agent === value}
              >
                <WhoDot who={who} />
                {label}
                <Count>{count('agent', value)}</Count>
              </Toggle.Root>
            ))}
          </HStack>
        </HStack>
      }
      label="Find a TODO"
      more={
        !filtered && (
          <Button mt="sm" onClick={() => setAll(!all)} size="sm" usage="ghost">
            {all ? 'Show fewer' : `Show all ${props.rules.length}`}
          </Button>
        )
      }
      placeholder="Paste the comment, or search by component or rule"
      search={search}
      status={(query, found, total) =>
        query || filtered
          ? `${found} of ${total} kinds`
          : `${total} kinds of TODO`
      }
    >
      {props.children}
    </Finder>
  )
}

function Count(props: { children: number }) {
  return (
    <cerberus.span color="page.text.100" fontVariantNumeric="tabular-nums">
      {props.children}
    </cerberus.span>
  )
}
