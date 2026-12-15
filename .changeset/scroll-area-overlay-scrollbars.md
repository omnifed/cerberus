---
'@cerberus-design/react': minor
'@cerberus/panda-preset': minor
'@cerberus-design/data-grid': minor
---

Add the `ScrollArea` component: a scroll container with overlay scrollbars that take no layout space, show only on the axis that overflows and fade in on hover or scroll. The Data Grid viewport now uses it, so wide grids get a visible horizontal scrollbar. The `scrollable` pattern's `hideScrollbar` now also hides the scrollbar in Firefox and no longer reserves a gutter.
