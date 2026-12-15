'use client'

import { Download, Save } from '@carbon/icons-react'
import { Menu, SplitButton } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <SplitButton actionText="Save" unstyled>
      <Menu.Item value="save_as">
        <Save size={16} />
        Save As
      </Menu.Item>
      <Menu.Item value="export">
        <Download size={16} />
        Export
      </Menu.Item>
    </SplitButton>
  )
}
