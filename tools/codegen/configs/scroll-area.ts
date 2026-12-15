import { scrollAreaAnatomy } from '@ark-ui/react/anatomy'
import { defineComponent } from '../manifest'

export const scrollAreaConfig = defineComponent({
  key: 'scroll-area',
  anatomy: scrollAreaAnatomy,
  description: `
The ScrollArea component is a scrollable container with overlay scrollbars. The bars take no layout space, so showing or hiding them never shifts the content. They show only on the axis that overflows, fade in while the pointer is over the area or while it scrolls, and look the same in every browser and OS.

Use it when the native scrollbar would take space you need or when there would be no visible scrollbar at all, like a wide table or grid. For a plain CSS container that keeps the browser's own scrollbar, use the \`scrollable\` pattern instead.
  `,

  abstractions: [
    {
      name: 'El',
      file: 'scroll-area',
      description:
        'An abstraction that renders the viewport, the content, a scrollbar with a thumb on each axis, and the corner',
      isDefaultExport: true,
      types: ['ScrollAreaProps'],
    },
  ],

  arkMembers: ['RootProvider', 'Context'],

  a11y: {
    notes: [
      'When the content overflows on both axes the viewport is focusable, so keyboard users can scroll it with the arrow keys, Page Up, Page Down, Home and End. Otherwise they scroll it by moving focus to the content inside.',
      'Moving focus with Tab into an element outside the visible area scrolls it into view.',
      'The scrollbars have no ARIA role. Screen readers and keyboards use the native scroll position of the viewport.',
      'With `prefers-reduced-motion` the bars show and hide without a fade. With `forced-colors` the thumb uses the system text color.',
    ],
  },
})
