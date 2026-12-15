'use client'

import { Download, Save } from '@carbon/icons-react'
import { Menu, SplitButton } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <SplitButton
      actionText="Save"
      palette="danger"
      shape="sharp"
      textTransform="uppercase"
      transform="skewX(-10deg)"
    >
      <Menu.Item
        value="save_as"
        _highlighted={{ color: 'danger.text.initial' }}
      >
        <Save size={16} />
        Save As
      </Menu.Item>
      <Menu.Item value="export" _highlighted={{ color: 'danger.text.initial' }}>
        <Download size={16} />
        Export
      </Menu.Item>
    </SplitButton>
  )
}
