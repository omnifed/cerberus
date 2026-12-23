'use client'

import { TOUR_STEPS } from '@/data/migration/tour'
import { Box, HStack } from '@/styled-system/jsx'
import { Button, cerberus, Steps } from '@cerberus-design/react'
import { useRef, useState, type ReactNode } from 'react'
import { StepMarker } from '../step-marker'
import { FinisherContext } from './fix-stage.client'
import { LookStage } from './look-stage.client'
import { OptionCards } from './option-cards.client'
import { PickStage, type FileEdits } from './pick-stage.client'
import { RewriteStage, type TourFile } from './rewrite-stage.client'
import { VerifyStage } from './verify-stage'

const COUNT = TOUR_STEPS.length
const FINISHERS = [
  {
    id: 'claude',
    label: 'Claude Code',
    detail: 'Claude makes the edits. You choose how things look.',
    recommended: true,
  },
  {
    id: 'you',
    label: 'You',
    detail: 'One card at a time, with your code and a suggested fix.',
  },
]

interface TourExplorerProps {
  texts: ReactNode[]
  check: ReactNode
  fix: ReactNode
  edits: FileEdits[]
  files: TourFile[]
}

export function TourExplorer(props: TourExplorerProps) {
  const [current, setCurrent] = useState(0)
  const [finisher, setFinisher] = useState('claude')
  const list = useRef<HTMLDivElement>(null)

  const stages = [
    props.check,
    <PickStage edits={props.edits} key="pick" />,
    <RewriteStage files={props.files} key="rewrite" />,
    <OptionCards
      key="finish"
      label="Who finishes"
      onChange={setFinisher}
      options={FINISHERS}
      value={finisher}
    />,
    props.fix,
    <LookStage key="look" />,
    <VerifyStage key="verify" />,
  ]

  /** Moves focus too: the button that was pressed is gone. */
  function go(index: number) {
    const next = (index + COUNT) % COUNT
    setCurrent(next)
    const trigger = list.current?.querySelectorAll('button')[next]
    trigger?.focus({ preventScroll: true })
    trigger?.scrollIntoView({ behavior: 'instant', block: 'nearest' })
  }

  return (
    <FinisherContext.Provider value={finisher}>
      <Steps.Root
        bgColor="page.surface.initial/80"
        border="1px solid"
        borderColor="page.border.100"
        count={COUNT}
        gap="0"
        mt="lg"
        onStepChange={({ step }) => setCurrent(Math.min(step, COUNT - 1))}
        overflow="hidden"
        rounded="2xl"
        step={current}
      >
        <Steps.List
          ref={list}
          css={{ display: 'contents', '@/2xl': { display: 'flex' } }}
        >
          {TOUR_STEPS.map((step, i) => (
            <Steps.Item
              index={i}
              key={step.label}
              css={{
                '&[data-orientation=horizontal]': {
                  borderColor: 'page.border.initial',
                  display: 'block',
                  flex: 'none',
                  pe: '0',
                  '&:not(:first-child)': {
                    borderTopStyle: 'solid',
                    borderTopWidth: '1px',
                  },
                  '@/2xl': {
                    flex: '1 1 0',
                    '&:not(:first-child)': { borderTopWidth: '0' },
                    '&:not(:last-child)::after': {
                      bgColor:
                        i < current
                          ? 'action.bg.initial'
                          : 'page.border.initial',
                      content: '""',
                      h: '2px',
                      insetInlineStart: 'calc(50% + 1.125rem)',
                      pos: 'absolute',
                      top: '2rem',
                      w: 'calc(100% - 2.25rem)',
                    },
                  },
                },
              }}
              style={{ order: i * 2 }}
            >
              <Steps.Trigger
                css={{
                  '&[data-orientation=horizontal]': {
                    flexDirection: 'row',
                    gap: '0.75rem',
                    minH: '13',
                    px: 'md',
                    py: 'sm',
                    rounded: 'none',
                    textAlign: 'start',
                    w: 'full',
                    _focusVisible: { outlineOffset: '-3px' },
                    '@/2xl': {
                      flexDirection: 'column',
                      gap: 'sm',
                      pb: '0.875rem',
                      pt: '1.125rem',
                      px: 'xs',
                      textAlign: 'center',
                    },
                  },
                }}
              >
                <StepMarker done={i < current} number={i + 1} />
                <cerberus.span
                  color={i === current ? 'page.text.initial' : 'inherit'}
                  fontSize={{ base: '0.9375rem', lg: '0.8125rem' }}
                  fontWeight={i === current ? '600' : '400'}
                >
                  {step.label}
                </cerberus.span>
              </Steps.Trigger>
            </Steps.Item>
          ))}
        </Steps.List>

        {TOUR_STEPS.map((step, i) => (
          <Steps.Content
            index={i}
            key={step.label}
            css={{
              '&:not([hidden])': { display: 'flex' },
              flexDirection: 'column',
              _focusVisible: { outlineOffset: '-3px' },
              '@/2xl': {
                borderColor: 'page.border.initial',
                borderTopStyle: 'solid',
                borderTopWidth: '1px',
                minH: '27.25rem',
                '&:not([hidden])': {
                  display: 'grid',
                  gridTemplateColumns: '14.5rem minmax(0, 1fr)',
                },
              },
            }}
            style={{ order: i * 2 + 1 }}
          >
            {/* On a phone the buttons come after what they act on */}
            <Box
              css={{
                display: 'contents',
                '@/2xl': {
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.625rem',
                  p: 'lg',
                },
              }}
            >
              <cerberus.p
                color="page.text.initial"
                fontSize="xl"
                fontWeight="600"
                lineHeight="1.3"
                textWrap="balance"
                css={{ pt: 'xs', px: 'md', '@/2xl': { p: '0' } }}
              >
                {step.title}
              </cerberus.p>
              <cerberus.p
                color="page.text.200"
                fontSize="sm"
                lineHeight="1.6"
                css={{ px: 'md', py: 'sm', '@/2xl': { p: '0' } }}
              >
                {props.texts[i]}
              </cerberus.p>
              <HStack
                gap="sm"
                css={{ order: '3', p: 'md', '@/2xl': { mt: 'auto', p: '0' } }}
              >
                {i > 0 && (
                  <Button onClick={() => go(i - 1)} size="sm" usage="ghost">
                    Back
                  </Button>
                )}
                <Button onClick={() => go(i + 1)} shape="rounded" size="sm">
                  {i < COUNT - 1 ? 'Next' : 'Start again'}
                </Button>
              </HStack>
            </Box>
            <Box
              bgColor="page.surface.100/45"
              borderColor="page.border.initial"
              borderTopStyle="solid"
              borderTopWidth="1px"
              minW="0"
              css={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr)',
                order: '2',
                p: i === 2 ? '0' : 'md',
                '@/2xl': {
                  alignContent: i === 2 ? 'start' : 'center',
                  borderInlineStartStyle: 'solid',
                  borderInlineStartWidth: '1px',
                  borderColor: 'page.border.initial',
                  borderTopWidth: '0',
                  p: i === 2 ? '0' : 'lg',
                },
              }}
            >
              {stages[i]}
            </Box>
          </Steps.Content>
        ))}
      </Steps.Root>
      <cerberus.p color="page.text.100" fontSize="0.8125rem" pb="lg" pt="sm">
        A sample booking app. Nothing here runs or changes code.
      </cerberus.p>
    </FinisherContext.Provider>
  )
}
