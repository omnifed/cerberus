'use client'

import { MIGRATION_STEPS, WHO, type Who } from '@/data/migration/steps'
import { Box, HStack } from '@/styled-system/jsx'
import { Button, cerberus, Show, Steps } from '@cerberus-design/react'
import { useState, type ReactNode } from 'react'
import { TextLink } from './inline'
import { useMigrationProgress } from './progress.client'
import { StepMarker } from './step-marker'
import { WhoDot, WhoLabel } from './who'

const EVERYONE = Object.keys(WHO) as Who[]
const COUNT = MIGRATION_STEPS.length

interface StepsExplorerProps {
  /** What each step's panel says, rendered on the server. */
  panels: ReactNode[]
}

export function StepsExplorer(props: StepsExplorerProps) {
  const [current, setCurrent] = useState(0)
  const progress = useMigrationProgress()

  function mark(index: number) {
    const done = progress.isDone(index + 1)
    progress.setDone(index + 1, !done)
    if (!done && index < COUNT - 1) setCurrent(index + 1)
  }

  return (
    <Box
      bgColor="page.surface.initial/80"
      border="1px solid"
      borderColor="page.border.100"
      containerType="inline-size"
      mb="lg"
      overflow="hidden"
      rounded="2xl"
    >
      <HStack
        borderBottomStyle="solid"
        borderBottomWidth="1px"
        borderColor="page.border.initial"
        flexWrap="wrap"
        gap="sm"
        justify="space-between"
        px="lg"
        py="0.875rem"
      >
        <cerberus.p
          aria-live="polite"
          color="page.text.initial"
          fontSize="sm"
          fontWeight="600"
        >
          {progress.label}
        </cerberus.p>
        <HStack columnGap="md" flexWrap="wrap" rowGap="xs">
          {EVERYONE.map((who) => (
            <WhoLabel key={who} who={who} />
          ))}
        </HStack>
      </HStack>

      <Steps.Root
        count={COUNT}
        onStepChange={({ step }) => setCurrent(Math.min(step, COUNT - 1))}
        orientation="vertical"
        step={current}
        containerType="normal"
        gap="0"
        css={{
          // On a narrow page each panel sits under its step
          display: 'flex',
          '@/2xl': {
            alignItems: 'stretch',
            display: 'grid',
            gridTemplateColumns: '16.5rem minmax(0, 1fr)',
          },
        }}
      >
        <Steps.List
          css={{ display: 'contents', '@/2xl': { display: 'flex', py: 'sm' } }}
        >
          {MIGRATION_STEPS.map((step, i) => {
            const done = progress.isDone(i + 1)
            return (
              <Steps.Item
                index={i}
                key={step.id}
                css={{
                  borderColor: 'page.border.initial',
                  '&:not(:last-child)': { pb: '0' },
                  '&:not(:first-child)': {
                    borderTopStyle: 'solid',
                    borderTopWidth: '1px',
                  },
                  '@/2xl': {
                    '&:not(:first-child)': { borderTopWidth: '0' },
                    // The line to the next step
                    '&:not(:last-child)::after': {
                      bgColor: done
                        ? 'action.bg.initial'
                        : 'page.border.initial',
                      content: '""',
                      h: 'calc(100% - 1.75rem)',
                      insetInlineStart: '2.3125rem',
                      pos: 'absolute',
                      top: 'calc(50% + 0.875rem)',
                      w: '2px',
                    },
                  },
                }}
                style={{ order: i * 2 }}
              >
                <Steps.Trigger
                  alignItems="center"
                  minH="13"
                  px="lg"
                  py="sm"
                  rounded="none"
                  css={{
                    '&[data-current]': {
                      bgColor: 'action.navigation.initial/12',
                    },
                    _focusVisible: { outlineOffset: '-3px' },
                  }}
                >
                  <StepMarker done={done} number={i + 1} />
                  <Steps.Title flex="1" fontWeight="inherit">
                    {step.title}
                    <cerberus.span srOnly>
                      {`. ${WHO[step.who]}.${done ? ' Done.' : ''}`}
                    </cerberus.span>
                  </Steps.Title>
                  <WhoDot who={step.who} />
                </Steps.Trigger>
              </Steps.Item>
            )
          })}
        </Steps.List>

        {/* One grid cell for every panel, so the box keeps its height */}
        <Box
          css={{
            display: 'contents',
            '@/2xl': {
              borderInlineStartStyle: 'solid',
              borderInlineStartWidth: '1px',
              borderColor: 'page.border.initial',
              display: 'grid',
              minW: '0',
            },
          }}
        >
          {MIGRATION_STEPS.map((step, i) => (
            <Steps.Content
              index={i}
              key={step.id}
              minW="0"
              css={{
                '&:not([hidden])': { display: 'flex' },
                flexDirection: 'column',
                gap: 'lg',
                pb: 'lg',
                pt: 'sm',
                px: 'lg',
                _focusVisible: { outlineOffset: '-3px' },
                '@/2xl': {
                  minH: '30rem',
                  px: 'xl',
                  py: 'lg',
                },
              }}
              style={{ order: i * 2 + 1 }}
            >
              {props.panels[i]}
              <HStack flexWrap="wrap" gap="lg" mt="auto">
                <Button
                  onClick={() => mark(i)}
                  shape="rounded"
                  size="sm"
                  usage={progress.isDone(i + 1) ? 'outlined' : 'filled'}
                >
                  {progress.isDone(i + 1) ? 'Mark as not done' : 'Mark done'}
                </Button>
                <cerberus.span fontSize="sm">
                  <TextLink
                    href={`#${step.id}`}
                  >{`Read step ${i + 1}`}</TextLink>
                </cerberus.span>
              </HStack>
            </Steps.Content>
          ))}
        </Box>
      </Steps.Root>

      <Show when={progress.done.length > 0}>
        <Box
          borderColor="page.border.initial"
          borderTopStyle="solid"
          borderTopWidth="1px"
          px="md"
          py="xs"
        >
          <Button
            onClick={() => {
              progress.clear()
              setCurrent(0)
            }}
            size="sm"
            usage="ghost"
          >
            Clear my progress
          </Button>
        </Box>
      </Show>
    </Box>
  )
}
