'use client'

import { Information } from '@carbon/icons-react'
import { Tooltip } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Tooltip.Root openDelay={400} positioning={{ placement: 'top' }}>
      <Tooltip.Trigger>
        <Information />
      </Tooltip.Trigger>

      <Tooltip.Positioner>
        <Tooltip.Content
          bgColor="page.surface.100"
          border="1px solid"
          borderColor="danger.border.initial"
          color="page.text.initial"
          maxW="17rem"
          p="md"
          rounded="md"
          textStyle="body-sm"
          unstyled
        >
          <Tooltip.Arrow unstyled />
          The content and arrow have no recipe styles. The trigger keeps its
          recipe styles.
        </Tooltip.Content>
      </Tooltip.Positioner>
    </Tooltip.Root>
  )
}
