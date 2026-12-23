import { For, Steps } from '@cerberus-design/react'
import { STEPS } from './data'

export function VerticalDemo() {
  return (
    <Steps
      count={STEPS.length}
      defaultStep={1}
      flexDirection={{ base: 'column', md: 'row' }}
      orientation="vertical"
      px="md"
    >
      <Steps.List w={{ base: 'full', md: '1/2' }}>
        <For each={STEPS}>
          {(step, index) => (
            <Steps.ItemGroup
              description={step.description}
              index={index}
              key={step.title}
            >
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
