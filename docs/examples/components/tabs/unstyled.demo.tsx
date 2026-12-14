import { Box } from '@/styled-system/jsx'
import { Tabs } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Box w="1/2">
      <Tabs.Root defaultValue="asphodel" unstyled>
        <Tabs.ListGroup>
          <Tabs.Trigger value="asphodel">Asphodel</Tabs.Trigger>
          <Tabs.Trigger value="tartarus">Tartarus</Tabs.Trigger>
        </Tabs.ListGroup>
        <Tabs.Content value="asphodel">
          A peaceful and quiet region of the underworld.
        </Tabs.Content>
        <Tabs.Content value="tartarus">
          A deep abyss used as a dungeon of torment and suffering.
        </Tabs.Content>
      </Tabs.Root>
    </Box>
  )
}
