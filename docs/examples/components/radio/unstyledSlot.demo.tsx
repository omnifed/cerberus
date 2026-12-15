import { Box } from '@/styled-system/jsx'
import { For, RadioGroup } from '@cerberus-design/react'

const options = [
  { label: 'Cerberus', value: 'cerberus' },
  { label: 'Hades', value: 'hades' },
  { label: 'Zeus', value: 'zeus' },
]

export function UnstyledSlotDemo() {
  return (
    <Box w="1/2">
      <RadioGroup.Root defaultValue="cerberus" justifyContent="center">
        <For each={options}>
          {(option) => (
            <RadioGroup.Item key={option.value} value={option.value}>
              <RadioGroup.ItemControl
                bgColor="page.surface.200"
                h="5"
                rounded="xs"
                transform="skewX(-10deg)"
                w="5"
                _checked={{ bgColor: 'danger.bg.initial' }}
                unstyled
              />
              <RadioGroup.ItemText textTransform="uppercase">
                {option.label}
              </RadioGroup.ItemText>
              <RadioGroup.ItemHiddenInput />
            </RadioGroup.Item>
          )}
        </For>
      </RadioGroup.Root>
    </Box>
  )
}
