'use client'

import { Information } from '@carbon/icons-react'
import { Tooltip } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Tooltip content="This tooltip has no recipe styles." unstyled>
      <Information />
    </Tooltip>
  )
}
