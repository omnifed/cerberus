import { Toaster, type ToasterProps } from '@ark-ui/react/toast'
import {
  NotificationActionTrigger as ActionTrigger,
  NotificationCloseTrigger as CloseTrigger,
  NotificationDescription as Description,
  NotificationRoot as Root,
  NotificationTitle,
  type NotificationTitleProps,
} from './primitives'

/**
 * This module contains the v1 Notification names, kept as aliases of the
 * `Notification` parts.
 * @module 'notification/aliases'
 */

/** @deprecated Use `Toaster` from `@ark-ui/react/toast`, or `NotificationCenter`. */
export type NotificationProviderProps = ToasterProps
/** @deprecated Use `Toaster` from `@ark-ui/react/toast`, or `NotificationCenter`. */
export const NotificationProvider = Toaster

/** @deprecated Use `Notification.Root`. */
export const NotificationRoot = Root

/** @deprecated Use `Notification.Title`. */
export type NotificationHeadingProps = NotificationTitleProps
/** @deprecated Use `Notification.Title`. */
export const NotificationHeading = NotificationTitle

/** @deprecated Use `Notification.Description`. */
export const NotificationDescription = Description

/** @deprecated Use `Notification.CloseTrigger`. */
export const NotificationCloseTrigger = CloseTrigger

/** @deprecated Use `Notification.ActionTrigger`. */
export const NotificationActionTrigger = ActionTrigger

/**
 * The v1 object of the Notification parts.
 * @deprecated Use the `Notification` object: `Notification.Root`,
 * `Notification.Title`, `Notification.Description`,
 * `Notification.CloseTrigger` and `Notification.ActionTrigger`.
 */
export const NotificationParts = {
  Root,
  Heading: NotificationTitle,
  Description,
  CloseTrigger,
  ActionTrigger,
}
