# ScrollArea API reference

The ScrollArea component is a scrollable container with overlay scrollbars. The bars take no layout space, so showing or hiding them never shifts the content. They show only on the axis that overflows, fade in while the pointer is over the area or while it scrolls, and look the same in every browser and OS.

Use it when the native scrollbar would take space you need or when there would be no visible scrollbar at all, like a wide table or grid. For a plain CSS container that keeps the browser's own scrollbar, use the `scrollable` pattern instead.

Import: `import { ScrollArea } from '@cerberus-design/react'`

<!-- api-reference -->

## Parts

### ScrollArea.El (abstraction)

An abstraction that renders the viewport, the content, a scrollbar with a thumb on each axis, and the corner

Also accepts all props of `ScrollArea.Root`.

### ScrollArea.Root (primitive)

The root container of the ScrollArea component.

Selector: `[data-scope="scroll-area"][data-part="root"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | No | — | The unique identifier of the machine. |
| `ids` | `ElementIds` | No | — | The ids of the scroll area elements |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-overflow-x` | Present when the content overflows the x-axis. |
| `data-overflow-y` | Present when the content overflows the y-axis. |

| CSS variable | Description |
| --- | --- |
| `--corner-width` | The width of the Root. |
| `--corner-height` | The height of the Root. |
| `--thumb-width` | The width of the slider thumb. |
| `--thumb-height` | The height of the slider thumb. |

### ScrollArea.Viewport (primitive)

The viewport primitive part of the ScrollArea component.

Selector: `[data-scope="scroll-area"][data-part="viewport"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-ownedby` | Set by the component |
| `data-at-top` | Present when scrolled to the top edge. |
| `data-at-bottom` | Present when scrolled to the bottom edge. |
| `data-at-left` | Present when scrolled to the left edge. |
| `data-at-right` | Present when scrolled to the right edge. |
| `data-overflow-x` | Present when the content overflows the x-axis. |
| `data-overflow-y` | Present when the content overflows the y-axis. |

| CSS variable | Description |
| --- | --- |
| `--scroll-area-overflow-x-start` | The distance from the horizontal start edge in pixels. |
| `--scroll-area-overflow-x-end` | The distance from the horizontal end edge in pixels. |
| `--scroll-area-overflow-y-start` | The distance from the vertical start edge in pixels. |
| `--scroll-area-overflow-y-end` | The distance from the vertical end edge in pixels. |

### ScrollArea.Content (primitive)

The content primitive part of the ScrollArea component.

Selector: `[data-scope="scroll-area"][data-part="content"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-overflow-x` | Present when the content overflows the x-axis. |
| `data-overflow-y` | Present when the content overflows the y-axis. |

### ScrollArea.Scrollbar (primitive)

The scrollbar primitive part of the ScrollArea component.

Selector: `[data-scope="scroll-area"][data-part="scrollbar"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `orientation` | `Orientation` | No | — |  |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-ownedby` | Set by the component |
| `data-orientation` | The orientation of the scrollbar. |
| `data-scrolling` | Present when scrolling. |
| `data-hover` | Present when hovered. |
| `data-dragging` | Present when in the dragging state. |
| `data-overflow-x` | Present when the content overflows the x-axis. |
| `data-overflow-y` | Present when the content overflows the y-axis. |

### ScrollArea.Thumb (primitive)

The thumb primitive part of the ScrollArea component.

Selector: `[data-scope="scroll-area"][data-part="thumb"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-ownedby` | Set by the component |
| `data-orientation` | The orientation of the thumb. |
| `data-hover` | Present when hovered. |
| `data-dragging` | Present when in the dragging state. |

### ScrollArea.Corner (primitive)

The corner primitive part of the ScrollArea component.

Selector: `[data-scope="scroll-area"][data-part="corner"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-ownedby` | Set by the component |
| `data-hover` | Present when hovered. |
| `data-state` | `"hidden"` \| `"visible"` |
| `data-overflow-x` | Present when the content overflows the x-axis. |
| `data-overflow-y` | Present when the content overflows the y-axis. |

### ScrollArea.RootProvider (primitive)

The root container of the ScrollArea component, driven by state created with `useScrollArea()`.

Selector: `[data-scope="scroll-area"][data-part="root"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | `UseScrollAreaReturn` | Yes | — |  |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-overflow-x` | Present when the content overflows the x-axis. |
| `data-overflow-y` | Present when the content overflows the y-axis. |

| CSS variable | Description |
| --- | --- |
| `--corner-width` | The width of the Root. |
| `--corner-height` | The height of the Root. |
| `--thumb-width` | The width of the slider thumb. |
| `--thumb-height` | The height of the slider thumb. |

### ScrollArea.Context (primitive)

Exposes the ScrollArea state to a render function. Renders no element.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `children` | `(context: UseScrollAreaContext) => ReactNode` | Yes | — |  |

## Context API

`ScrollArea.Context` and `useScrollArea()` expose the component's state and methods:

| Property | Type | Description |
| --- | --- | --- |
| `isAtTop` | `boolean` | Whether the scroll area is at the top. |
| `isAtBottom` | `boolean` | Whether the scroll area is at the bottom. |
| `isAtLeft` | `boolean` | Whether the scroll area is at the left. |
| `isAtRight` | `boolean` | Whether the scroll area is at the right. |
| `hasOverflowX` | `boolean` | Whether the scroll area has horizontal overflow. |
| `hasOverflowY` | `boolean` | Whether the scroll area has vertical overflow. |
| `getScrollProgress` | `() => Point` | Get the scroll progress as values between 0 and 1. |
| `scrollToEdge` | `(details: ScrollToEdgeDetails) => void` | Scroll to the edge of the scroll area. |
| `scrollTo` | `(details: ScrollToDetails) => void` | Scroll to specific coordinates. |
| `getScrollbarState` | `(props: ScrollbarProps) => ScrollbarState` | Returns the state of the scrollbar. |

## Accessibility

When the content overflows on both axes the viewport is focusable, so keyboard users can scroll it with the arrow keys, Page Up, Page Down, Home and End. Otherwise they scroll it by moving focus to the content inside.

Moving focus with Tab into an element outside the visible area scrolls it into view.

The scrollbars have no ARIA role. Screen readers and keyboards use the native scroll position of the viewport.

With `prefers-reduced-motion` the bars show and hide without a fade. With `forced-colors` the thumb uses the system text color.
