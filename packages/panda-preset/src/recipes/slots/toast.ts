import { toastAnatomy } from '@ark-ui/react'
import { defineSlotRecipe } from '@pandacss/dev'
import type { SlotRecipeConfig } from '@pandacss/types'
import { iconButton } from '../iconButton'
import { focusStates } from '../shared/states'

/**
 * This module contains the toast recipe.
 * @module
 */

export const toast: Partial<SlotRecipeConfig> = defineSlotRecipe({
  className: 'toast',
  description: 'The styles for Notification components',
  slots: [...toastAnatomy.keys(), 'icon'],
  jsx: [
    'Notification',
    'Notification.Root',
    'Notification.Icon',
    'Notification.Title',
    'Notification.Description',
    'Notification.CloseTrigger',
    'Notification.ActionTrigger',
    'Notification.Center',
    'NotificationCenter',
    // v1 names, kept as deprecated aliases
    'NotificationRoot',
    'NotificationHeading',
    'NotificationDescription',
    'NotificationCloseTrigger',
    'NotificationActionTrigger',
    'NotificationParts.Root',
    'NotificationParts.Heading',
    'NotificationParts.Description',
    'NotificationParts.CloseTrigger',
    'NotificationParts.ActionTrigger',
  ],

  base: {
    root: {
      alignItems: 'center',
      display: 'flex',
      gap: 'md',
      h: 'var(--height)',
      minW: '23rem',
      opacity: 'var(--opacity)',
      overflowWrap: 'anywhere',
      paddingInlineEnd: 'xs',
      position: 'relative',
      rounded: 'sm',
      scale: 'var(--scale)',
      shadow: 'md',
      translate: 'var(--x) var(--y) 0',
      willChange: 'translate, opacity, scale',
      zIndex: 'var(--z-index)',
      transitionDuration: 'slow',
      transitionProperty: 'translate, scale, opacity, height',
      transitionTimingFunction: 'default',
      userSelect: 'none',
      _subtleEmphasis: {
        bgColor: 'page.surface.200',
        borderLeft: '3px solid',
        borderLeftColor: 'colorPalette.border.initial',
        color: 'page.text.initial',
        _page: {
          colorPalette: 'action',
        },
      },
      _highEmphasis: {
        bgColor: 'colorPalette.surface.200',
        color: 'colorPalette.text.200',
        _page: {
          colorPalette: 'page',
        },
      },
      _info: {
        colorPalette: 'info',
      },
      _success: {
        colorPalette: 'success',
      },
      _warning: {
        colorPalette: 'warning',
      },
      _danger: {
        colorPalette: 'danger',
      },
    },
    icon: {
      paddingInlineStart: 'md',
      _subtleEmphasis: {
        color: 'colorPalette.text.100',
      },
      _highEmphasis: {
        color: 'colorPalette.text.200',
      },
    },
    title: {
      color: 'inherit',
      textStyle: 'heading-2xs',
    },
    description: {
      color: 'inherit',
      textStyle: 'body-sm',
      ['& :is(a)']: {
        rounded: 'sm',
        textStyle: 'link',
        _focusVisible: focusStates._focusVisible,
      },
    },
    actionTrigger: {
      marginBlockStart: 'xs',
    },
    closeTrigger: {
      ...iconButton.base,
      bgColor: 'transparent',
      color: 'inherit',
      _hover: {
        bgColor: 'colorPalette.ghost.hover',
        color: 'colorPalette.text.100',
      },
    },
  },
})
