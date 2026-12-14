import { Box } from '@/styled-system/jsx'
import { For, Tabs } from '@cerberus-design/react'

const tabs = [
  { value: 'asphodel', label: 'Asphodel' },
  { value: 'tartarus', label: 'Tartarus' },
]

export function UnstyledSlotDemo() {
  return (
    <Box w="1/2">
      <Tabs.Root defaultValue="asphodel">
        <Tabs.ListGroup>
          <For each={tabs}>
            {(tab) => (
              <Tabs.Trigger
                key={tab.value}
                value={tab.value}
                color="page.text.200"
                cursor="pointer"
                paddingInline="md"
                paddingBlock="sm"
                textStyle="label-md"
                textTransform="uppercase"
                _selected={{ color: 'danger.text.initial' }}
                unstyled
              >
                {tab.label}
              </Tabs.Trigger>
            )}
          </For>
        </Tabs.ListGroup>

        <Tabs.Content
          value="asphodel"
          bgColor="page.surface.200"
          paddingBlock="md"
          paddingInline="md"
          unstyled
        >
          A peaceful and quiet region of the underworld.
        </Tabs.Content>
        <Tabs.Content
          value="tartarus"
          bgColor="page.surface.200"
          paddingBlock="md"
          paddingInline="md"
          unstyled
        >
          A deep abyss used as a dungeon of torment and suffering.
        </Tabs.Content>
      </Tabs.Root>
    </Box>
  )
}
