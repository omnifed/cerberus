# @cerberus/tokens

## 2.1.0

### Patch Changes

- 0b2488f: Fix two light-mode colors that generated the token's name instead of
  a color, so browsers dropped the styles that used them (#2976).

  - **Acheron:** `page.bg.300` is now `#fbeddb`. The track of an unchecked
    `Switch` and the fill of a disabled `Slider` were transparent.
  - **Oceanus:** `secondaryAction.bg.active` is now `#b9bcca`. A filled `Button`
    or `IconButton` with the `secondaryAction` palette lost its background while
    pressed.

## 2.0.0

### Major Changes

- dfc5ef2: Migrate ecosystem to PandaCSS v2

### Patch Changes

- fe66ca6: Patch token sync from Figma

## 1.9.0

### Patch Changes

- 90a8175: chore: update oceanus page tokens

## 1.8.1

### Patch Changes

- 3a6b273: Update oceanus tokens and text-nodes
- 3e48fb2: Support opacity tokens in figma-sync job
- 0729d63: fixes focus ring for input recipe
- 07a2410: Update menu recipe to use z-index layering
- 03fa4ad: Update tokens: slider, switch & add page.text.static
- 2bcb32f: Add 'text-wrap: pretty' to text styles

## 1.8.0

### Minor Changes

- c378057: Force minor version from missed opportunity

## 1.8.0

### Minor Changes

- 0dad388: Refactor Oceanus to register primitive colors locally

### Patch Changes

- d38326b: Force patch update to ensure 3.0 works
- fa6539e: Update docs

## 1.7.0

### Minor Changes

- 5e1ff38: Improve Figma SDK and add helpers export path

### Patch Changes

- 5fa4042: Update Oceanus gradient token

## 1.6.0

### Minor Changes

- 86c01a4: Add Oceanus theme

### Patch Changes

- d475347: Replace prettier with oxfmt
- e17f2a9: Dependency update
- ec21994: Dependency Updates
- ee1ed7c: Update token values on certain palettes
- e46a821: Update Oceana page tokens

## 1.5.0

### Minor Changes

- 6f0b035: Add "visibility" feature option to the DataGrid columns API and new
  "search" and "filter" icons to the Cerberus icons context.

### Patch Changes

- db81fe9: bump depedencies to latest
- 914a3be: Depedency updates
- a25eec3: Security Vuln dependency patches
