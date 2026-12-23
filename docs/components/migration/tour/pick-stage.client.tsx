'use client'

import { css, cx } from '@/styled-system/css'
import { Stack } from '@/styled-system/jsx'
import { cerberus, Switch } from '@cerberus-design/react'
import { useState } from 'react'
import { arrive, card } from './styles'

export interface FileEdits {
  file: string
  /** How many edits each transform makes in it. */
  edits: Partial<Record<string, number>>
}

const TRANSFORMS = [
  { name: 'v2/imports', does: 'Moves parts into namespaces' },
  { name: 'v2/config', does: 'Points Panda at the design system' },
  { name: 'v2/styling', does: 'Renames modes, themes and fonts' },
  { name: 'v2/props', does: 'Updates props and variants' },
]

const row = css({
  minH: '16',
  overflow: 'hidden',
  pb: '0.875rem',
  pos: 'relative',
  pt: '0.625rem',
  px: 'md',
})

const bar = css({
  bgColor: 'action.navigation.initial',
  bottom: '0',
  h: '3px',
  insetInlineStart: '0',
  pos: 'absolute',
  transformOrigin: 'left',
  w: 'full',
  _motionSafe: {
    transitionDuration: '300ms',
    transitionProperty: 'transform',
    transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  },
})

/** Turn transforms on and off, and see how much they'd change. */
export function PickStage(props: { edits: FileEdits[] }) {
  const [off, setOff] = useState<string[]>([])
  const countOf = (transform: string) =>
    props.edits.reduce((sum, { edits }) => sum + (edits[transform] ?? 0), 0)
  const most = Math.max(...TRANSFORMS.map(({ name }) => countOf(name)))
  const on = TRANSFORMS.filter(({ name }) => !off.includes(name))
  const total = on.reduce((sum, { name }) => sum + countOf(name), 0)
  const files = props.edits.filter(({ edits }) =>
    on.some(({ name }) => edits[name]),
  ).length

  return (
    <div>
      <Stack className={arrive} gap="sm">
        {TRANSFORMS.map(({ name, does }) => {
          const checked = !off.includes(name)
          return (
            <div className={cx(card, row)} key={name}>
              <Switch
                checked={checked}
                gap="0.875rem"
                onCheckedChange={(details) =>
                  setOff(
                    details.checked
                      ? off.filter((other) => other !== name)
                      : [...off, name],
                  )
                }
                size="sm"
                w="full"
              >
                <Switch.Label
                  alignItems="center"
                  display="flex"
                  flex="1"
                  justifyContent="space-between"
                />
                <span>
                  <cerberus.span
                    color="page.text.initial"
                    display="block"
                    fontFamily="mono"
                    fontSize="sm"
                    lineHeight="1.4"
                  >
                    {name}
                  </cerberus.span>
                  <cerberus.span
                    color="page.text.200"
                    fontSize="0.8125rem"
                    lineHeight="1.4"
                  >
                    {does}
                  </cerberus.span>
                </span>
                <cerberus.span
                  color="page.text.200"
                  fontSize="0.8125rem"
                  fontVariantNumeric="tabular-nums"
                  whiteSpace="nowrap"
                >
                  {countOf(name)} edits
                </cerberus.span>
              </Switch>
              <span
                aria-hidden
                className={bar}
                style={{
                  transform: `scaleX(${checked ? countOf(name) / most : 0})`,
                }}
              />
            </div>
          )
        })}
      </Stack>
      <cerberus.p
        aria-live="polite"
        color="page.text.200"
        fontSize="0.9375rem"
        pt="md"
        css={{
          '& b': {
            color: 'page.text.initial',
            fontSize: '2xl',
            fontVariantNumeric: 'tabular-nums',
            fontWeight: '600',
          },
        }}
      >
        <b>{total}</b> edits in <b>{files}</b> files
      </cerberus.p>
    </div>
  )
}
