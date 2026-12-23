'use client'

import { Button, Clipboard } from '@cerberus-design/react'

/** Copies the command that finds one kind of TODO in someone's code. */
export function CopySearch(props: { command: string }) {
  return (
    <Clipboard.Root value={props.command}>
      <Clipboard.Trigger asChild>
        <Button size="sm" usage="ghost">
          <Clipboard.Indicator copied="Copied">
            Copy the search command
          </Clipboard.Indicator>
        </Button>
      </Clipboard.Trigger>
    </Clipboard.Root>
  )
}
