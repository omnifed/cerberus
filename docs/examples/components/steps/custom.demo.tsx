'use client'

import { Search } from '@carbon/icons-react'
import { For, Steps } from '@cerberus-design/react'
import { STEPS } from './data'

export function CustomDemo() {
  return (
    <Steps count={STEPS.length} defaultStep={1} px="md">
      <Steps.List>
        <For each={STEPS}>
          {(step, index) => (
            <Steps.ItemGroup index={index} key={step.title}>
              {/* An icon instead of the number and check */}
              <Steps.Indicator rounded="md">
                <Search />
              </Steps.Indicator>
              <Steps.Title textStyle="label-md" />
              {step.title}
            </Steps.ItemGroup>
          )}
        </For>
      </Steps.List>

      <For each={STEPS}>
        {(step, index) => (
          <Steps.Content
            bgColor="page.surface.200"
            index={index}
            key={step.title}
            p="md"
          >
            {step.content}
          </Steps.Content>
        )}
      </For>
    </Steps>
  )
}
