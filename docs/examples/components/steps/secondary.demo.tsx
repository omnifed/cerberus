import { Button, For, Group, Steps } from '@cerberus-design/react'
import { STEPS } from './data'

export function SecondaryDemo() {
  return (
    <Steps
      count={STEPS.length}
      defaultStep={1}
      palette="secondaryAction"
      px="md"
    >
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
