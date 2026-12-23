'use client'

import { Button, For, Group, Steps } from '@cerberus-design/react'
import { STEPS } from './data'

export function ProgressDemo() {
  return (
    <Steps count={STEPS.length} defaultStep={1} px="md">
      <Steps.Context>
        {(steps) => (
          <span>
            {steps.value} of {steps.count} done
          </span>
        )}
      </Steps.Context>
      <Steps.Progress />

      <For each={STEPS}>
        {(step, index) => (
          <Steps.Content index={index} key={step.title}>
            {step.content}
          </Steps.Content>
        )}
      </For>
      <Steps.CompletedContent>Your workspace is ready.</Steps.CompletedContent>

      <Group gap="sm">
        <Steps.PrevTrigger asChild>
          <Button size="sm" usage="outlined">
            Back
          </Button>
        </Steps.PrevTrigger>
        <Steps.NextTrigger asChild>
          <Button size="sm">Next</Button>
        </Steps.NextTrigger>
      </Group>
    </Steps>
  )
}
