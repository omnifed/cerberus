import { scrollAreaAnatomy } from '@ark-ui/react'
import { defineSlotRecipe } from '@pandacss/dev'
import type { SlotRecipeConfig } from '@pandacss/types'

/**
 * This module contains the scrollArea recipe.
 * @module
 */

// A bar is shown while the pointer is over the root, while that axis scrolls
// or while its thumb is dragged. Ark sets these attributes on the scrollbar.
const SHOWN = '&:is([data-hover], [data-scrolling], [data-dragging])'

/**
 * Styles for the scrollArea family components: overlay scrollbars that take no
 * layout space, fade in on hover or scroll, and only show on the axis that
 * overflows.
 * @definition [ARK docs](https://ark-ui.com/react/docs/components/scroll-area)
 * @definition [ScrollArea docs](https://cerberus.digitalu.design/react/scroll-area)
 */
export const scrollArea: Partial<SlotRecipeConfig> = defineSlotRecipe({
  className: 'scrollArea',
  slots: scrollAreaAnatomy.keys(),
  base: {
    root: {
      '--scroll-area-thumb-size': '{spacing.1.5}',
      '--scroll-area-thumb-size-active': '{spacing.2.5}',
      display: 'flex',
      flexDirection: 'column',
      // Keep the bars' z-index local so they never cover page-level layers
      isolation: 'isolate',
      minH: '0',
      minW: '0',
      overflow: 'hidden',
      pos: 'relative',
    },

    viewport: {
      flex: '1',
      h: 'full',
      minH: '0',
      outline: 'none',
      overscrollBehavior: 'contain',
      w: 'full',
      // Hide the native bars in every engine; ours overlay the content instead
      scrollbarWidth: 'none',
      '&::-webkit-scrollbar': {
        display: 'none',
      },
      _focusVisible: {
        outline: '3px solid',
        outlineColor: 'action.border.focus',
        outlineOffset: '-3px',
      },
    },

    content: {
      minW: 'full',
    },

    scrollbar: {
      display: 'flex',
      opacity: '0',
      padding: '0.5',
      pointerEvents: 'none',
      transitionDuration: 'slow',
      transitionDelay: '{durations.slower}',
      transitionProperty: 'opacity',
      transitionTimingFunction: 'ease-out',
      zIndex: 'sticky',
      [SHOWN]: {
        opacity: '1',
        pointerEvents: 'auto',
        transitionDelay: '0s',
        transitionDuration: 'fast',
      },
      // The thumb starts at the track's start along the scroll axis (Ark moves
      // it with a transform) and hugs the outer edge across it
      alignItems: 'flex-start',
      justifyContent: 'flex-end',
      _horizontal: {
        flexDirection: 'column',
        h: 'calc(var(--scroll-area-thumb-size-active) + {spacing.1})',
        '&:not([data-overflow-x])': {
          display: 'none',
        },
      },
      _vertical: {
        flexDirection: 'row',
        w: 'calc(var(--scroll-area-thumb-size-active) + {spacing.1})',
        '&:not([data-overflow-y])': {
          display: 'none',
        },
      },
      _motionReduce: {
        transition: 'none',
      },
    },

    thumb: {
      bgColor: 'page.text.initial/30',
      flexShrink: '0',
      rounded: 'full',
      transitionDuration: 'fast',
      transitionProperty: 'background-color, height, width',
      transitionTimingFunction: 'ease-out',
      _horizontal: {
        h: 'var(--scroll-area-thumb-size)',
      },
      _vertical: {
        w: 'var(--scroll-area-thumb-size)',
      },
      // Grow when the bar itself is hovered or the thumb is dragged
      '[data-scope=scroll-area][data-part=scrollbar]:hover > &, &[data-dragging]':
        {
          bgColor: 'page.text.initial/55',
          _horizontal: {
            h: 'var(--scroll-area-thumb-size-active)',
          },
          _vertical: {
            w: 'var(--scroll-area-thumb-size-active)',
          },
        },
      _motionReduce: {
        transition: 'none',
      },
      // Windows High Contrast drops background colors: keep the thumb visible
      '@media (forced-colors: active)': {
        bgColor: 'CanvasText',
        forcedColorAdjust: 'none',
      },
    },

    corner: {
      bgColor: 'transparent',
    },
  },
})
