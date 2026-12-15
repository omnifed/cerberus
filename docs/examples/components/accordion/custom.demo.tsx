import { Accordion } from '@cerberus-design/react'
import { Box } from 'styled-system/jsx'

export function CustomDemo() {
  return (
    <Box w="2/3">
      <Accordion.Root transform="skewX(-10deg)">
        <Accordion.Item
          bgColor="danger.bg.initial"
          borderColor="danger.border.initial"
          value="one"
        >
          <Accordion.ItemTrigger
            data-indicator-position="start"
            color="danger.text.200"
          >
            <Accordion.ItemIndicator>🔥</Accordion.ItemIndicator>
            Cerberus
          </Accordion.ItemTrigger>

          <Accordion.ItemContent
            color="danger.text.200"
            px="md"
            textStyle="body-md"
          >
            Cerberus is the three-headed dog that guards the gates of the
            Underworld and our sweet baby boi protecting the integrity of your
            design system.
          </Accordion.ItemContent>
        </Accordion.Item>
      </Accordion.Root>
    </Box>
  )
}
