'use client'

import { Toaster, type CreateToasterReturn } from '@ark-ui/react/toast'
import { useMemo, type ReactNode } from 'react'
import { Box } from 'styled-system/jsx'
import { extractParts } from '../../internal/extract-parts'
import type { ButtonProps } from '../buttons/button'
import { Button } from '../buttons/index'
import { Show } from '../show/index'
import { ToastCloseTrigger } from './close-trigger'
import { MatchNotificationIcon } from './match-icon'
import {
  NotificationActionTrigger,
  NotificationCloseTrigger,
  NotificationDescription,
  NotificationIcon,
  NotificationRoot,
  NotificationTitle,
} from './primitives'
import { toaster } from './toaster'
import type { NotifyOptions } from './types'

/**
 * This module contains an abstraction of the Notification parts.
 * @module 'notification/center'
 */

const PARTS = {
  root: NotificationRoot,
  icon: NotificationIcon,
  title: NotificationTitle,
  description: NotificationDescription,
  actionTrigger: NotificationActionTrigger,
  closeTrigger: NotificationCloseTrigger,
}

const typeToPalette: Record<string, ButtonProps['palette']> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'danger',
}

export interface NotificationCenterProps {
  /**
   * The toaster whose toasts the center renders.
   * @default toaster
   */
  toaster?: CreateToasterReturn
  /**
   * Whether to remove the `toast` recipe styles from every part of every
   * toast. The action button keeps its Button styles.
   * @default false
   */
  unstyled?: boolean
  /**
   * Direct `Notification.Root`, `Notification.Icon`, `Notification.Title`,
   * `Notification.Description`, `Notification.ActionTrigger` or
   * `Notification.CloseTrigger` children whose props are applied to that part
   * in every toast. Other children are ignored.
   */
  children?: ReactNode
}

/**
 * The NotificationCenter component is an abstraction of the Notification
 * parts that renders every toast of the `toaster` with its type icon, title,
 * description, optional action and close trigger. Direct part children patch
 * that part in every toast, e.g. `<Notification.Title textTransform="uppercase" />`.
 * @description [Cerberus Docs](https://cerberus.digitalu.design/docs/components/notifications)
 * @description [Ark Docs](https://ark-ui.com/docs/components/toast)
 * @example
 * ```tsx
 * <NotificationCenter />
 * ```
 */
export function NotificationCenter(props: NotificationCenterProps) {
  const { toaster: customToaster, unstyled, children } = props
  const cachedToaster = useMemo(() => customToaster || toaster, [customToaster])
  const { parts } = extractParts(children, PARTS)

  return (
    <Toaster toaster={cachedToaster}>
      {(toast) => (
        <NotificationRoot
          key={toast.id}
          data-emphasis={(toast as NotifyOptions).usage ?? 'high'}
          unstyled={unstyled}
          {...parts.root}
        >
          <MatchNotificationIcon {...toast} iconProps={parts.icon} />

          <Box flex="1" paddingBlock="sm">
            <NotificationTitle {...parts.title}>
              {toast.title}
            </NotificationTitle>
            <NotificationDescription {...parts.description}>
              {toast.description}
            </NotificationDescription>
            <Show when={toast.action}>
              <NotificationActionTrigger asChild {...parts.actionTrigger}>
                <Button
                  palette={typeToPalette[String(toast.type)]}
                  usage="ghost"
                  size="sm"
                >
                  {toast.action?.label}
                </Button>
              </NotificationActionTrigger>
            </Show>
          </Box>

          <ToastCloseTrigger {...parts.closeTrigger} />
        </NotificationRoot>
      )}
    </Toaster>
  )
}
