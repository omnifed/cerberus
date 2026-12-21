'use client'

import {
  cerberus,
  For,
  Tag,
  type ClosableTagProps,
} from '@cerberus-design/react'

const palettes: NonNullable<ClosableTagProps['palette']>[] = [
  'secondaryAction',
  'page',
  'danger',
]
const usages: NonNullable<ClosableTagProps['usage']>[] = ['filled', 'outlined']

export function ClosableDemo() {
  const handleClick = () => {
    console.log('Clicked!')
  }

  return (
    <cerberus.div display="flex" flexDirection="column" gap="md">
      <For each={usages}>
        {(usage) => (
          <cerberus.div key={usage} display="flex" gap="md">
            <For each={palettes}>
              {(palette) => (
                <Tag
                  key={palette}
                  palette={palette}
                  usage={usage}
                  onClick={handleClick}
                >
                  {palette}
                </Tag>
              )}
            </For>
          </cerberus.div>
        )}
      </For>

      <cerberus.div display="flex" gap="md">
        <Tag pending onClick={handleClick}>
          Pending
        </Tag>
      </cerberus.div>
    </cerberus.div>
  )
}
