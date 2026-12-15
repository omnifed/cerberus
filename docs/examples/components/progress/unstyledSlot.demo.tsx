'use client'

import { HStack, VStack } from '@/styled-system/jsx'
import { CircularProgress, ProgressBar } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <VStack gap="xl" w="3/4">
      <ProgressBar id="unstyled-slot-bar" label="Uploading" now={60} size="md">
        <ProgressBar.Bar
          bgColor="danger.bg.initial"
          h="full"
          transform="skewX(-10deg)"
          transitionDuration="normal"
          transitionProperty="width"
          unstyled
        />
      </ProgressBar>

      <HStack gap="md">
        <CircularProgress defaultValue={60} label="Uploading">
          <CircularProgress.Label
            color="danger.text.initial"
            fontWeight="bold"
            textStyle="label-sm"
            unstyled
          />
        </CircularProgress>
      </HStack>
    </VStack>
  )
}
