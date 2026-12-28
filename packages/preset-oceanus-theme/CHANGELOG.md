# @cerberus/preset-oceanus-theme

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

## 1.9.0

No changes in this release.

## 1.8.1

### Patch Changes

- 03fa4ad: Update tokens: slider, switch & add page.text.static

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

### Patch Changes

- 79f23bf: bump weekly deps

## 1.6.0

### Minor Changes

- 86c01a4: Add Oceanus theme

## 1.5.0

### Minor Changes

- 6f0b035: Add "visibility" feature option to the DataGrid columns API and new
  "search" and "filter" icons to the Cerberus icons context.

### Patch Changes

- db81fe9: bump depedencies to latest
- 914a3be: Depedency updates
- a25eec3: Security Vuln dependency patches
