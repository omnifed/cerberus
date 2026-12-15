'use client'

import { useCerberusContext } from '../../context/cerberus'
import { Spinner } from '../spinner/index'
import { NotificationIcon, type NotificationIconProps } from './primitives'
import type { NotifyOptions } from './types'

/**
 * This private module contains a component that returns the correct icon for a
 * notification based on the palette. If there is no result, it is assumed to
 * be a 'loading' type.
 * @module 'notification/match-icon'
 */

export type MatchNotificationIconProps = NotifyOptions & {
  /** Props for the `Notification.Icon` part, e.g. from a patch child */
  iconProps?: NotificationIconProps
}

export function MatchNotificationIcon(props: MatchNotificationIconProps) {
  const { icons } = useCerberusContext()
  const type = (props.type || 'info') as keyof typeof icons

  const Icon = icons[type] || ToastLoadingIcon

  return (
    <NotificationIcon data-emphasis={props.usage} {...props.iconProps}>
      <Icon />
    </NotificationIcon>
  )
}

function ToastLoadingIcon() {
  return <Spinner size="1rem" />
}
