'use client'

import { HStack, VStack } from '@/styled-system/jsx'
import { CircularProgress, ProgressBar } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <VStack gap="xl" w="3/4">
      <ProgressBar
        id="custom-bar"
        label="Custom progress bar"
        now={60}
        usage="block"
        bgColor="page.surface.200"
        h="4"
        transform="skewX(-10deg)"
      >
        <ProgressBar.Bar
          bgColor="danger.bg.initial"
          bgImage="none"
          rounded="none"
        />
      </ProgressBar>

      <HStack gap="md">
        <CircularProgress defaultValue={60} label="Awake">
          <CircularProgress.CircleRange
            stroke="danger.border.initial"
            strokeLinecap="butt"
          />
        </CircularProgress>
        <CircularProgress defaultValue={100} label="Guarded">
          <CircularProgress.CircleRange
            stroke="danger.border.initial"
            strokeLinecap="butt"
            _isComplete={{ stroke: 'page.text.initial' }}
          />
        </CircularProgress>
      </HStack>
    </VStack>
  )
}
