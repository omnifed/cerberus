'use client'

import { useCerberusContext } from '../../context/cerberus'
import {
  NotificationCloseTrigger,
  type NotificationCloseTriggerProps,
} from './primitives'

/**
 * This private module contains a abstraction of the close trigger primitive.
 * @module 'notification/close-trigger'
 */

export function ToastCloseTrigger(props: NotificationCloseTriggerProps) {
  const { icons } = useCerberusContext()
  const { close: CloseIcon } = icons

  return (
    <NotificationCloseTrigger {...props}>
      <CloseIcon />
    </NotificationCloseTrigger>
  )
}
