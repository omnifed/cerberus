import { For, Steps } from '@cerberus-design/react'
import { STEPS } from './data'

export function UnstyledDemo() {
  return (
    <Steps count={STEPS.length} px="md" unstyled w="full">
      <Steps.List>
        <For each={STEPS}>
          {(step, index) => (
            <Steps.ItemGroup index={index} key={step.title}>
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
