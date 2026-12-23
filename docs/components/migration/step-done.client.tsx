'use client'

import { MIGRATION_STEPS } from '@/data/migration/steps'
import { Box, HStack } from '@/styled-system/jsx'
import { Checkbox } from '@cerberus-design/react'
import type { PropsWithChildren } from 'react'
import { useMigrationProgress } from './progress.client'
import { WhoLabel } from './who'

/** Who does a step, how to tell it's done, and a box to tick. */
export function StepDone(props: PropsWithChildren<{ step: number }>) {
  const progress = useMigrationProgress()
  const step = MIGRATION_STEPS[props.step - 1]

  return (
    <Box
      bgColor="page.surface.initial/60"
      border="1px solid"
      borderColor="page.border.100"
      mb="2xl"
      mt="lg"
      px="lg"
      py="md"
      rounded="xl"
      css={{
        '& p': { pb: '0', textStyle: 'body-sm', lineHeight: '1.6' },
        '& code': { bgColor: 'transparent', fontSize: '0.92em', p: '0' },
      }}
    >
      <WhoLabel who={step.who} />
      <HStack
        flexWrap="wrap"
        gap="sm"
        justify="space-between"
        pt="sm"
        rowGap="md"
      >
        <Box flex="1 1 20rem">{props.children}</Box>
        <Checkbox
          checked={progress.isDone(props.step)}
          onCheckedChange={({ checked }) =>
            progress.setDone(props.step, checked === true)
          }
          size="sm"
        >
          Step {props.step} is done
        </Checkbox>
      </HStack>
    </Box>
  )
}
