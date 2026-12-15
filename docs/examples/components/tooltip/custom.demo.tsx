'use client'

import { Information } from '@carbon/icons-react'
import { Tooltip } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <Tooltip content="Cerberus guards the gates of the Underworld.">
      <Information />
      <Tooltip.Trigger
        color="danger.text.initial"
        _hover={{ color: 'danger.text.100' }}
      />
      <Tooltip.Content
        bgColor="danger.bg.initial"
        color="danger.text.200"
        textTransform="uppercase"
        transform="skewX(-10deg)"
        _open={{ animationStyle: 'slide-fade-in' }}
      />
      <Tooltip.Arrow
        css={{ '--arrow-background': '{colors.danger.bg.initial}' }}
      />
      <Tooltip.ArrowTip borderColor="danger.bg.initial" />
    </Tooltip>
  )
}
