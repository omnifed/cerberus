import { stepsAnatomy } from '@ark-ui/react'
import { defineSlotRecipe } from '@pandacss/dev'
import type { SlotRecipeConfig } from '@pandacss/types'
import { action, secondaryAction } from '../shared/palettes'
import { focusStates } from '../shared/states'

/**
 * This module contains the steps recipe.
 * @module
 */

/** Below this width a horizontal list shows only the current step's title. */
const narrow = '@container steps (max-width: 35.99rem)'

/**
 * Styles for the steps family components
 * @definition [ARK docs](https://ark-ui.com/react/docs/components/steps)
 * @definition [Steps docs](https://cerberus.digitalu.design/react/steps)
 */
export const steps: Partial<SlotRecipeConfig> = defineSlotRecipe({
  className: 'steps',
  slots: [...stepsAnatomy.keys(), 'title', 'description'],

  base: {
    root: {
      '--steps-marker': 'sizes.7',
      '--steps-gap': 'spacing.2',
      containerName: 'steps',
      containerType: 'inline-size',
      display: 'flex',
      flexDirection: 'column',
      gap: 'lg',
      w: 'full',
    },
    list: {
      display: 'flex',
      w: 'full',
      _vertical: {
        flexDirection: 'column',
      },
    },
    item: {
      flex: '1 1 0',
      minW: '0',
      position: 'relative',
      _vertical: {
        flex: 'none',
        '&:not(:last-child)': {
          pb: 'lg',
        },
      },
      [narrow]: {
        '&[data-orientation=horizontal]': {
          alignItems: 'center',
          display: 'flex',
          flex: '1 1 auto',
          gap: 'var(--steps-gap)',
          '&:last-child': {
            flex: '0 1 auto',
          },
          '&:not(:last-child)': {
            pe: 'var(--steps-gap)',
          },
        },
      },
    },
    trigger: {
      alignItems: 'center',
      color: 'page.text.200',
      cursor: 'pointer',
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--steps-gap)',
      minH: '11',
      minW: '0',
      rounded: 'md',
      textAlign: 'center',
      w: 'full',
      ...focusStates,
      _hover: {
        color: 'page.text.initial',
      },
      '&[data-current]': {
        color: 'page.text.initial',
      },
      // Linear steps can't be opened from the list
      '&[tabindex="-1"]': {
        cursor: 'default',
        _hover: {
          color: 'page.text.200',
        },
      },
      _vertical: {
        alignItems: 'flex-start',
        flexDirection: 'row',
        gap: 'md',
        minH: 'var(--steps-marker)',
        textAlign: 'start',
      },
      [narrow]: {
        '&[data-orientation=horizontal]': {
          flexDirection: 'row',
          textAlign: 'start',
          w: 'auto',
        },
      },
    },
    indicator: {
      bgColor: 'page.surface.initial',
      border: '2px solid',
      borderColor: 'page.border.200',
      color: 'page.text.200',
      display: 'grid',
      flexShrink: '0',
      fontSize: 'xs',
      fontVariantNumeric: 'tabular-nums',
      fontWeight: '600',
      h: 'var(--steps-marker)',
      placeItems: 'center',
      rounded: 'full',
      w: 'var(--steps-marker)',
      '&[data-current]': {
        borderColor: 'colorPalette.border.initial',
        color: 'page.text.initial',
      },
      '&[data-complete]': {
        bgColor: 'colorPalette.bg.initial',
        borderColor: 'colorPalette.border.initial',
        color: 'colorPalette.text.initial',
      },
      '& > svg': {
        h: '4',
        w: '4',
      },
      _motionSafe: {
        transitionDuration: 'fast',
        transitionProperty: 'background-color, border-color, color',
      },
    },
    title: {
      display: 'block',
      fontSize: 'sm',
      fontWeight: '600',
      lineHeight: '1.4',
      minW: '0',
      overflowWrap: 'anywhere',
      px: '1',
      // The number and check are decoration, so say it in words
      '& > [data-part=completed-label]': {
        srOnly: true,
      },
      '[data-orientation=vertical] > &': {
        alignSelf: 'center',
        px: '0',
      },
      [narrow]: {
        '[data-orientation=horizontal]:not([data-current]) > &': {
          srOnly: true,
        },
      },
    },
    description: {
      color: 'page.text.200',
      display: 'block',
      fontWeight: '400',
      [narrow]: {
        '[data-orientation=horizontal] &': {
          srOnly: true,
        },
      },
    },
    separator: {
      bgColor: 'page.border.200',
      '&[data-complete]': {
        bgColor: 'colorPalette.border.initial',
      },
      '&[data-orientation=horizontal]': {
        h: '2px',
        insetInlineStart:
          'calc(50% + var(--steps-marker) / 2 + var(--steps-gap))',
        position: 'absolute',
        top: 'calc(var(--steps-marker) / 2 - 1px)',
        w: 'calc(100% - var(--steps-marker) - var(--steps-gap) * 2)',
        [narrow]: {
          flex: '1 1 0',
          minW: '2',
          position: 'static',
          w: 'auto',
        },
      },
      _vertical: {
        bottom: '1',
        insetInlineStart: 'calc(var(--steps-marker) / 2 - 1px)',
        position: 'absolute',
        top: 'calc(var(--steps-marker) + 0.25rem)',
        w: '2px',
      },
      _motionSafe: {
        transitionDuration: 'fast',
        transitionProperty: 'background-color',
      },
    },
    content: {
      color: 'page.text.initial',
      minW: '0',
      rounded: 'md',
      w: 'full',
      ...focusStates,
    },
    nextTrigger: {
      ...focusStates,
      _disabled: { cursor: 'not-allowed', opacity: '0.5' },
    },
    prevTrigger: {
      ...focusStates,
      _disabled: { cursor: 'not-allowed', opacity: '0.5' },
    },
    progress: {
      bgColor: 'page.border.200',
      h: '1',
      overflow: 'hidden',
      position: 'relative',
      rounded: 'full',
      w: 'full',
      _after: {
        bgColor: 'colorPalette.border.initial',
        content: '""',
        h: 'full',
        insetInlineStart: '0',
        position: 'absolute',
        top: '0',
        w: 'var(--percent)',
        _motionSafe: {
          transitionDuration: 'fast',
          transitionProperty: 'width',
        },
      },
    },
  },

  variants: {
    palette: {
      action: {
        root: action,
      },
      secondaryAction: {
        root: secondaryAction,
      },
    },
  },

  defaultVariants: {
    palette: 'action',
  },
})
