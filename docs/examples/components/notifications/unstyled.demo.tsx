'use client'

import {
  Button,
  createToaster,
  NotificationCenter,
} from '@cerberus-design/react'

const unstyledToaster = createToaster({
  placement: 'bottom-end',
  overlap: false,
  gap: 16,
})

export function UnstyledDemo() {
  return (
    <>
      <Button
        onClick={() =>
          unstyledToaster.create({
            type: 'success',
            title: 'Unstyled notification',
            description: 'The toast recipe styles are removed from every part.',
          })
        }
      >
        Show unstyled
      </Button>

      <NotificationCenter toaster={unstyledToaster} unstyled />
    </>
  )
}
