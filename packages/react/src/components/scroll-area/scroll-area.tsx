'use client'

import { extractParts } from '../../internal/extract-parts'
import {
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
  type ScrollAreaRootProps,
} from './primitives'

/**
 * The inner layers a consumer can override by passing them as direct children.
 * `scrollbar` and `thumb` patch both axes; the abstraction sets `orientation`.
 */
const PARTS = {
  viewport: ScrollAreaViewport,
  content: ScrollAreaContent,
  scrollbar: ScrollAreaScrollbar,
  thumb: ScrollAreaThumb,
  corner: ScrollAreaCorner,
}

export type ScrollAreaProps = ScrollAreaRootProps

/**
 * The ScrollArea component is an abstraction of the primitives that renders a
 * scrollable viewport with overlay scrollbars on both axes. The bars take no
 * layout space, show only on the axis that overflows, and fade in while the
 * pointer is over the area or while it scrolls. Non-part children render
 * inside the content. Direct `ScrollArea.Viewport`, `ScrollArea.Content`,
 * `ScrollArea.Scrollbar`, `ScrollArea.Thumb` or `ScrollArea.Corner` children
 * override that part; `Scrollbar` and `Thumb` patch both axes. A
 * `ScrollArea.Content` child with children replaces the default content.
 * @description [Cerberus Docs](https://cerberus.digitalu.design/docs/components/scroll-area)
 * @description [Ark Docs](https://ark-ui.com/docs/components/scroll-area)
 * @example
 * ```tsx
 * <ScrollArea h="20rem">
 *   <LongList />
 * </ScrollArea>
 * ```
 */
export function ScrollAreaEl(props: ScrollAreaProps) {
  const { children, ...rootProps } = props
  const { parts, content } = extractParts(children, PARTS)

  // Pull out `children` so a part child can replace the default content
  const { children: contentChildren, ...contentProps } = parts.content ?? {}

  return (
    <ScrollAreaRoot {...rootProps}>
      <ScrollAreaViewport {...parts.viewport}>
        <ScrollAreaContent {...contentProps}>
          {contentChildren ?? content}
        </ScrollAreaContent>
      </ScrollAreaViewport>

      <ScrollAreaScrollbar {...parts.scrollbar} orientation="vertical">
        <ScrollAreaThumb {...parts.thumb} />
      </ScrollAreaScrollbar>
      <ScrollAreaScrollbar {...parts.scrollbar} orientation="horizontal">
        <ScrollAreaThumb {...parts.thumb} />
      </ScrollAreaScrollbar>
      <ScrollAreaCorner {...parts.corner} />
    </ScrollAreaRoot>
  )
}
