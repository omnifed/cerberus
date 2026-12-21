'use client'

import { Box } from 'styled-system/jsx'
import { useCerberusContext } from '../../context/cerberus'
import { IconButton, type IconButtonProps } from '../buttons/index'
import { Show } from '../show/show'
import { TagClosableRoot, type TagClosableRootProps } from './primitives'

export type ClosableTagProps = Omit<TagClosableRootProps, 'onClick'> & {
  /**
   * When true, shows the tag's skeleton: a busy placeholder bar in place of
   * the label, and no close button.
   */
  pending?: boolean
  gradient?: never
  /**
   * Called when the close button is clicked.
   */
  onClick?: IconButtonProps['onClick']
}

/**
 * A `Tag.ClosableRoot` with a close `IconButton` (labelled "Close tag") that
 * calls `onClick`. `pending` shows the skeleton instead.
 * @example
 * ```tsx
 * <Tag.Closable onClick={handleClose}>Tag</Tag.Closable>
 * ```
 */
export function TagClosable(props: ClosableTagProps) {
  const { onClick, children, pending, palette, ...tagProps } = props

  const { icons } = useCerberusContext()
  const { close: Close } = icons

  return (
    <TagClosableRoot
      data-palette={palette}
      data-pending={pending || undefined}
      palette={palette}
      {...tagProps}
    >
      <Show
        when={pending}
        fallback={
          <>
            {children}
            {/* Fills the tag's inner height, so it stays inside the border */}
            <IconButton
              ariaLabel="Close tag"
              onClick={onClick}
              palette={closeButtonPalette(palette)}
              usage="ghost"
              size="sm"
              aspectRatio="square"
              h="full"
              w="auto"
            >
              <Close />
            </IconButton>
          </>
        }
      >
        {() => (
          // The global `aria-busy` skeleton: it pulses and hides the label
          <Box
            aria-busy
            data-part="skeleton"
            bgColor="page.surface.300"
            h="4"
            overflow="hidden"
            rounded="xs"
            w="12"
          >
            {children}
          </Box>
        )}
      </Show>
    </TagClosableRoot>
  )
}

/**
 * The close button's palette, as in the Figma: `action` on `secondaryAction`
 * and `page` tags, `danger` on `danger` tags.
 */
function closeButtonPalette(
  palette: ClosableTagProps['palette'],
): IconButtonProps['palette'] {
  return palette === 'danger' ? 'danger' : 'action'
}

/**
 * A closable tag; an alias of `Tag.Closable`.
 * @see {@link TagClosable}
 */
export const ClosableTag = TagClosable
