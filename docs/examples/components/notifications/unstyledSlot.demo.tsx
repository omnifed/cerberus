'use client'

import {
  Button,
  createToaster,
  Notification,
  NotificationCenter,
} from '@cerberus-design/react'

const slotToaster = createToaster({
  placement: 'bottom-end',
  overlap: false,
  gap: 16,
})

export function UnstyledSlotDemo() {
  return (
    <>
      <Button
        onClick={() =>
          slotToaster.create({
            type: 'warning',
            title: 'Cerberus Forever',
            description: "President's are temporary, but Cerberus is forever.",
          })
        }
      >
        Show notification
      </Button>

      <NotificationCenter toaster={slotToaster}>
        <Notification.Title
          color="danger.text.initial"
          fontWeight="bold"
          textTransform="uppercase"
          unstyled
        />
        <Notification.Description fontStyle="italic" unstyled />
      </NotificationCenter>
    </>
  )
}
