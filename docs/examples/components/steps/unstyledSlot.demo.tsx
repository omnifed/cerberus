'use client'

import { For, Steps } from '@cerberus-design/react'
import { STEPS } from './data'

export function UnstyledSlotDemo() {
  return (
    <Steps count={STEPS.length} defaultStep={1} px="md">
      <Steps.List>
        <For each={STEPS}>
          {(step, index) => (
            <Steps.ItemGroup index={index} key={step.title}>
              {/* Only the marker loses the recipe */}
              <Steps.Indicator
                color="action.text.200"
                textStyle="heading-sm"
                unstyled
              >
                {index + 1}
              </Steps.Indicator>
              {step.title}
            </Steps.ItemGroup>
          )}
        </For>
      </Steps.List>

      <For each={STEPS}>
        {(step, index) => (
          <Steps.Content index={index} key={step.title}>
            {step.content}
          </Steps.Content>
        )}
      </For>
    </Steps>
  )
}
