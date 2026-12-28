# @cerberus-design/data-grid

## 2.1.0

### Minor Changes

- 4715eee: Add the `ScrollArea` component: a scroll container with overlay
  scrollbars that take no layout space, show only on the axis that overflows and
  fade in on hover or scroll. The Data Grid viewport now uses it, so wide grids
  get a visible horizontal scrollbar. The `scrollable` pattern's `hideScrollbar`
  now also hides the scrollbar in Firefox and no longer reserves a gutter.

### Patch Changes

- 8d2c7be: Fix `DataGrid` ignoring `columns` changes after the first render. A
  new `columns` array now adds, removes and reorders columns, and cells and
  headers render from the latest definitions, so a column built from state (for
  example a checkbox column shown in edit mode) updates without a `key` rebuild.
  Columns that keep their `id` keep the user's pinning, visibility and resized
  width. A new `width` in a definition replaces the current width, and turning
  off a column's `pinning` or `visibility` feature unpins or shows it again.
  Memoize `columns` (for example with `useMemo`) so the grid only updates when
  they change.
- 40027bd: Fix `DataGrid` so `pagination.onFilterChange` uses the handler from
  the latest render, and a plain-number `pagination.count` passed on a later
  render updates the row and page counts. A `count` of `0` now keeps the grid in
  server-side mode, so filter and sort changes still reach your server when a
  query has no matches.
- e165c10: Fix `DataGrid` ignoring `pagination.pageSize` when `customRange` is
  also set. The grid now starts on `pageSize`, then falls back to the first
  value in `customRange`, then `25`. For example, `pageSize: 50` with
  `customRange: [10, 25, 50, 100]` starts at 50 instead of 10.
- 588e99a: Use the current pagination callbacks after DataGrid props change
  without recreating the grid store or resetting its state. Preserve
  signal-backed pagination and count getters in custom grid stores.
- 8f0f31e: Fix the published `dist` so Server Components can import Cerberus
  ([#2835](https://github.com/omnifed/cerberus/issues/2835)). A built module now
  starts with `'use client'` only when its source does. Factories, types, stores
  and constants no longer become client modules, and the directive is always the
  first statement, so it takes effect. `dist` also uses `react/jsx-runtime`
  instead of `react/jsx-dev-runtime`, so production builds no longer get an
  undefined `jsxDEV`.
- 32a5fa9: Fix missing CSS for a `colorPalette` that is only known at runtime,
  such as `<Box colorPalette={palette}>`, in apps that use `designSystem`.
  `createCerberusConfig` dropped the design system's `staticCss.css`, which
  generates every Cerberus palette. Your own `staticCss.css`, and the css from
  your presets, is now added to the design system's instead of replacing it.
  This adds about 25 KB of CSS (1.5 KB gzipped). If you added
  `colorPalette: ['*']` to `staticCss` as a workaround, you can remove it. If
  you use the Data Grid, upgrade `@cerberus-design/data-grid` as well: its own
  config dropped them too.
- 3ba521b: A new app with `designSystem: '@cerberus-design/react'` (or
  `/data-grid`) runs `panda codegen` again with only `@pandacss/dev` installed.
  The Cerberus preset named `@pandacss/preset-base` and `@pandacss/preset-panda`
  as strings, which Panda v2 resolves from your app, so codegen failed with
  `Cannot resolve entry module @pandacss/preset-base` unless you installed both.
  It now imports them: the design system's `dist/panda/preset.mjs` bundles them,
  and `@cerberus/panda-preset` on JSR lists them as dependencies. If you added
  either preset to your app only for this, you can remove it.
- Updated dependencies [6d4eac0]
- Updated dependencies [4b0d976]
- Updated dependencies [d1b1cee]
- Updated dependencies [88d36fe]
- Updated dependencies
- Updated dependencies [dea066b]
- Updated dependencies [8f0f31e]
- Updated dependencies [4cb1a35]
- Updated dependencies [f6be16c]
- Updated dependencies [3ba521b]
- Updated dependencies [76e0fa6]
- Updated dependencies [4715eee]
- Updated dependencies [b493d10]
- Updated dependencies [13f5a72]
- Updated dependencies [9d5589b]
- Updated dependencies [2004f39]
- Updated dependencies [9702038]
- Updated dependencies [288ceef]
- Updated dependencies [b07c10c]
  - @cerberus-design/react@2.1.0
  - @cerberus-design/signals@2.1.0

## 2.0.0

### Major Changes

- dfc5ef2: Migrate ecosystem to PandaCSS v2

### Patch Changes

- ec8e699: Pagination's `defaultPage` is typed `number | undefined` instead of
  `number | void`, so it can be passed to `Pagination.Root`'s `defaultPage`. No
  runtime change.
- Updated dependencies [97a1eef]
- Updated dependencies [5488e1c]
- Updated dependencies [dfc5ef2]
- Updated dependencies [ec3b3f1]
- Updated dependencies [046853c]
- Updated dependencies [1933651]
- Updated dependencies [9ac42f1]
- Updated dependencies [256e9b6]
- Updated dependencies [ab3eb24]
- Updated dependencies [1a39e77]
- Updated dependencies [cf80fb6]
- Updated dependencies [745c957]
- Updated dependencies [a2b059a]
- Updated dependencies [c655d46]
- Updated dependencies [987b9e8]
- Updated dependencies [856b518]
- Updated dependencies [737d4cb]
- Updated dependencies [751489c]
- Updated dependencies [a5552bb]
- Updated dependencies [a34ff37]
- Updated dependencies [1e6b73e]
  - @cerberus-design/signals@2.0.0
  - @cerberus-design/react@2.0.0

## 1.9.0

### Minor Changes

- 8cced3d: Updates Button sizes and adds SplitButton variants

### Patch Changes

- 087f458: Fix: update cta-dialog heading to be center aligned
- 9ceb04f: Fix Pagination ignoring the controlled page prop. page was consumed
  as a Panda CSS property. Add the forwardProps option to primitive factory
  methods.
- 90a8175: chore: update oceanus page tokens
- Updated dependencies [2725945]
- Updated dependencies [8cced3d]
- Updated dependencies [4b85c37]
- Updated dependencies [087f458]
- Updated dependencies [9ceb04f]
  - @cerberus-design/react@1.9.0
  - @cerberus-design/signals@1.9.0

## 1.8.1

### Patch Changes

- 1a294bd: Fix Compiler warnings
- Updated dependencies [1a294bd]
- Updated dependencies [629735e]
- Updated dependencies [efb94d9]
- Updated dependencies [2b43c35]
- Updated dependencies [5b6131c]
  - @cerberus-design/react@1.8.1
  - @cerberus-design/signals@1.8.1

## 1.8.0

### Minor Changes

- c378057: Force minor version from missed opportunity

### Patch Changes

- Updated dependencies [c378057]
  - @cerberus-design/react@1.8.0
  - @cerberus-design/signals@1.8.0

## 1.7.1

### Patch Changes

- d38326b: Force patch update to ensure 3.0 works
- Updated dependencies [d38326b]
  - @cerberus-design/react@1.7.1
  - @cerberus-design/signals@1.7.1

## 1.7.0

### Minor Changes

- 086f476: Add new pagination prop to Data Grid and deprecate related props

### Patch Changes

- 79f23bf: bump weekly deps
- Updated dependencies [79f23bf]
- Updated dependencies [c058e2e]
- Updated dependencies [212fe1c]
  - @cerberus-design/react@1.7.0
  - @cerberus-design/signals@1.7.0

## 1.6.0

### Patch Changes

- e17f2a9: Dependency update
- ec21994: Dependency Updates
- ee1ed7c: Update token values on certain palettes
- Updated dependencies [86c01a4]
- Updated dependencies [e17f2a9]
- Updated dependencies [ec21994]
- Updated dependencies [ee1ed7c]
  - @cerberus-design/react@1.6.0
  - @cerberus-design/signals@1.6.0

## 1.5.0

### Minor Changes

- 79a766e: Added support for an initial pending state to display via the
  `overlays.initial` property. This will be rendered in the viewport when the
  grid is mounted and `pending` for the first time. Any `pending` update after
  that phase will use the `overlays.pending` option.
- 6f0b035: Add "visibility" feature option to the DataGrid columns API and new
  "search" and "filter" icons to the Cerberus icons context.

### Patch Changes

- db81fe9: bump depedencies to latest
- 914a3be: Depedency updates
- a25eec3: Security Vuln dependency patches
- Updated dependencies [db81fe9]
- Updated dependencies [914a3be]
- Updated dependencies [a25eec3]
- Updated dependencies [6f0b035]
  - @cerberus-design/signals@1.5.0
  - @cerberus-design/react@1.5.0
