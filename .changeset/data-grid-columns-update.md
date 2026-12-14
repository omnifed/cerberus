---
'@cerberus-design/data-grid': patch
---

Fix `DataGrid` ignoring `columns` changes after the first render. A new `columns` array now adds, removes and reorders columns, and cells and headers render from the latest definitions, so a column built from state (for example a checkbox column shown in edit mode) updates without a `key` rebuild. Columns that keep their `id` keep the user's pinning, visibility and resized width. A new `width` in a definition replaces the current width, and turning off a column's `pinning` or `visibility` feature unpins or shows it again. Memoize `columns` (for example with `useMemo`) so the grid only updates when they change.
