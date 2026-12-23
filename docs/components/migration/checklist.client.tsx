'use client'

import { MIGRATION_STEPS } from '@/data/migration/steps'
import { css } from '@/styled-system/css'
import { Box, HStack } from '@/styled-system/jsx'
import { Button, cerberus, Checkbox, Show } from '@cerberus-design/react'
import { Inline } from './inline'
import { useMigrationProgress } from './progress.client'
import { StepMarker } from './step-marker'
import { WhoLabel } from './who'

const item = css({
  columnGap: 'md',
  display: 'grid',
  gridTemplateColumns: '1.75rem minmax(0, 1fr) auto',
  pos: 'relative',
  py: '0.875rem',
  // The line to the next step
  '&:not(:last-child)::before': {
    bgColor: 'page.border.initial',
    bottom: '-0.625rem',
    content: '""',
    insetInlineStart: '0.8125rem',
    pos: 'absolute',
    top: '2.875rem',
    w: '2px',
  },
  '&[data-done]:not(:last-child)::before': { bgColor: 'action.bg.initial' },
})

export function MigrationChecklist() {
  const progress = useMigrationProgress()

  return (
    <Box mb="2xl">
      <HStack
        borderBottomStyle="solid"
        borderBottomWidth="1px"
        borderColor="page.border.initial"
        justify="space-between"
        minH="11"
        pb="sm"
      >
        <cerberus.p
          aria-live="polite"
          color="page.text.initial"
          fontSize="sm"
          fontWeight="600"
        >
          {progress.label}
        </cerberus.p>
        <Show when={progress.done.length > 0}>
          <Button onClick={progress.clear} size="sm" usage="ghost">
            Clear my progress
          </Button>
        </Show>
      </HStack>

      <ol>
        {MIGRATION_STEPS.map((step, i) => {
          const done = progress.isDone(i + 1)
          return (
            <li className={item} data-done={done || undefined} key={step.id}>
              <StepMarker done={done} number={i + 1} />
              <div>
                <cerberus.a
                  color="page.text.initial"
                  fontWeight="600"
                  href={`#${step.id}`}
                  lineHeight="1.75rem"
                  rounded="xs"
                  _hover={{
                    color: 'action.navigation.initial',
                    textDecoration: 'underline',
                  }}
                  _focusVisible={{
                    outline: '3px solid',
                    outlineColor: 'action.border.focus',
                    outlineOffset: '2px',
                  }}
                >
                  {step.title}
                </cerberus.a>
                <cerberus.p
                  color="page.text.200"
                  fontSize="sm"
                  lineHeight="1.5"
                  pb="xs"
                >
                  <Inline>{step.lede}</Inline>
                </cerberus.p>
                <WhoLabel who={step.who} />
              </div>
              <Checkbox
                alignItems="flex-start"
                checked={done}
                justifyContent="flex-end"
                minH="11"
                minW="11"
                onCheckedChange={({ checked }) =>
                  progress.setDone(i + 1, checked === true)
                }
                size="sm"
              >
                <Checkbox.Label srOnly />
                Step {i + 1} is done
              </Checkbox>
            </li>
          )
        })}
      </ol>
    </Box>
  )
}
