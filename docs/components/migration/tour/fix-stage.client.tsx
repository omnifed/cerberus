'use client'

import { css, cx } from '@/styled-system/css'
import { Box, Grid, HStack, Stack } from '@/styled-system/jsx'
import { Button, cerberus } from '@cerberus-design/react'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Inline } from '../inline'
import { arrive, card } from './styles'
import { Tick } from './tick'

/** Who finishes, picked in the step before. */
export const FinisherContext = createContext('claude')

const DONE = [
  'Packages upgraded',
  'Styles regenerated',
  'Path alias added',
  '1 TODO fixed',
]

const crash = css({
  bgColor: 'danger.text.100',
  h: '2.5',
  rounded: 'full',
  w: '2.5',
})

interface FixStageProps {
  /** The code with its fix as a diff, and once it's applied. */
  suggested: ReactNode
  fixed: ReactNode
}

/** One card of what's left: a part that would crash, and its fix. */
export function FixStage(props: FixStageProps) {
  const claude = useContext(FinisherContext) === 'claude'
  const [applied, setApplied] = useState(false)

  return (
    <Box minW="0">
      <Grid
        as="ul"
        className={arrive}
        color="page.text.initial"
        columnGap="md"
        fontSize="sm"
        gridTemplateColumns={{ base: '1fr', md: '1fr 1fr' }}
        mb="lg"
        rowGap="sm"
      >
        {DONE.map((text) => (
          <HStack as="li" gap="0.625rem" key={text}>
            <Tick />
            {text}
          </HStack>
        ))}
      </Grid>

      <Stack className={cx(card, css({ minW: '0', p: 'md' }))} gap="0.75rem">
        <HStack
          color="page.text.200"
          fontSize="0.8125rem"
          justify="space-between"
        >
          <HStack color="page.text.initial" gap="sm">
            <span aria-hidden className={crash} />
            Will crash
          </HStack>
          <cerberus.code fontFamily="mono">guest-form.tsx:11</cerberus.code>
        </HStack>
        <cerberus.p color="page.text.initial" fontSize="sm" lineHeight="1.5">
          <Inline>
            {
              '`Field.HelperText` is outside its `Field`, so it throws when it renders.'
            }
          </Inline>
        </cerberus.p>
        {applied ? props.fixed : props.suggested}
        <HStack flexWrap="wrap" gap="md" minH="10">
          <Button
            onClick={() => setApplied(!applied)}
            shape="rounded"
            size="sm"
            usage={applied ? 'outlined' : 'filled'}
          >
            {applied ? 'Undo' : claude ? 'See Claude’s fix' : 'Apply the fix'}
          </Button>
          <cerberus.span
            aria-live="polite"
            color="success.text.100"
            fontSize="sm"
          >
            {applied &&
              (claude
                ? 'Claude wrapped it in Field.Root.'
                : 'Applied. On to the next card.')}
          </cerberus.span>
        </HStack>
      </Stack>
    </Box>
  )
}
