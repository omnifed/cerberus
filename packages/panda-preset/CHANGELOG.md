# @cerberus/panda-preset

## 2.1.0

### Minor Changes

- 88d36fe: No `Tag` takes the `action` palette any more, as in v1 (#2929). In
  `2.0.0`, `<Tag palette="action">` compiled with or without `onClick`. Without
  it, it rendered a filled tag with no palette styles, since the `tag` recipe
  has no `action`. `action` is gone from the `closableTag` recipe,
  `ClosableTagProps` and `TagProps`, so it's now a type error: use
  `secondaryAction`.

  Closable tags follow the closable Tag design. They take `secondaryAction` (the
  default), the new neutral `page`, or `danger`, each `filled` or `outlined`.
  They are `2rem` tall with a `1px` border. The close button is a ghost
  `IconButton` that fills the tag's height inside its border: `action`, or
  `danger` on a `danger` tag. While `pending`, the tag is neutral and shows a
  skeleton bar (the global `aria-busy` skeleton) in place of its label, with no
  close button. Every text color passes WCAG AA in each theme, light and dark.
  The filled `danger` closable tag is now `danger.text.100` on
  `danger.surface.100`, because `2.0.0`'s `danger.text.inverse` on
  `danger.bg.initial` failed contrast.

  The codemod rewrites a closable `palette="page"` in v1 code to
  `palette="secondaryAction"`, since v1 rendered it that way. Where it can't
  tell v1 code from v2, it flags it (`tag-closable-palette`).
- 4715eee: Add the `ScrollArea` component: a scroll container with overlay
  scrollbars that take no layout space, show only on the axis that overflows and
  fade in on hover or scroll. The Data Grid viewport now uses it, so wide grids
  get a visible horizontal scrollbar. The `scrollable` pattern's `hideScrollbar`
  now also hides the scrollbar in Firefox and no longer reserves a gutter.
- 13f5a72: Add `Steps`, which guides people through a task that has an order.
  `Steps.ItemGroup` renders a numbered step that turns into a check when it's
  done. It supports a vertical orientation, a `linear` mode, a progress bar and
  the action palettes, and a horizontal list shows only the current step's title
  in a narrow space.

  The codemod's check for parts outside their root knows the `Steps` parts.

### Patch Changes

- a7b0560: Size the `Accordion.ItemGroup` default chevron with the `Accordion`
  `size`: 24px at `lg` and 16px at `sm`. The default indicator is the icon
  itself (`asChild`), and the size rule only matched an icon inside the
  indicator, so the chevron stayed at 16px at every size. The rule now matches
  both forms.
- d1b1cee: Fix missing CSS for style props passed to the `cerberus` factory.
  Panda only extracts style props from its own `styled` factory, so
  `<cerberus.h2 textStyle="heading-md">` rendered a class with no CSS behind it.
  `createCerberusConfig` now adds `cerberusFactoryPlugin`, which lets Panda read
  `cerberus` from `@cerberus-design/react` as `styled`. If you build your config
  with Panda's `defineConfig`, add `cerberusFactoryPlugin()` to `plugins`.
- b07c10c: Only position the DatePicker `input` slot absolutely when it sits
  inside `DatePicker.Control`. A bare `DatePicker.Input` (for example, a v1
  `DatePickerInput` renamed to `DatePicker.Input` instead of
  `DatePicker.InputGroup`) used to stretch over its nearest positioned ancestor
  and blank the page. It now stays in the normal flow.
- Dependency updates since v2.0.0:

  - Update `@ark-ui/react` from `^5.40.0` to `^5.40.3`.
  - Update `@carbon/icons-react` from `^11.91.0` to `^11.94.0`.
  - Update `@pandacss/preset-base` from `^2.6.0` to `^2.8.0`.
  - Update `@pandacss/preset-panda` from `^2.6.0` to `^2.8.0`.
- 2fd8463: Fix the `display` and `sans` font tokens so they fall back to the v2
  `--font-body` variable before the v1 `--font-poppins` name. Apps that followed
  the v2 migration and set `--font-body` now get their font instead of the
  system `sans-serif`.
- 4cb1a35: Fix nested themes so the nearest `<Theme>` always wins (#2973).
  `<Theme mode="dark">` could render light on a light page, and a section in one
  theme could mix its colors with the page theme's. This now works for every
  theme and for `light`, `dark` and `system`, however deep you nest them.

  - **Browsers:** color modes now use CSS `@scope`, which needs Chrome or Edge
    118, Safari 17.4 or Firefox 146. In an older browser the `light` and `dark`
    classes do nothing, and the page follows the operating system.
  - `_dark`, `_light` and `_system` styles follow the nearest mode. They also
    apply on the element that sets the mode, such as `asChild` content, so a
    `_dark` style written on `<html class="dark">` now applies. It did nothing
    before.
  - These styles are one class less specific. They still win over base styles
    and lose to states such as `_hover`, as before. In `globalCss`, a `_dark`
    style on an element selector now loses to a class selector.
  - `<Theme theme="cerberus">` works inside another theme without
    `staticCss: { themes: ['cerberus'] }`. That saves about 77 KB of CSS (4 KB
    gzipped), unless you set `data-panda-theme="cerberus"` by hand without a
    mode class.
  - A nested Cerberus section sets every Cerberus token again, so an override of
    a token's CSS variable on `:root` doesn't reach inside it.
- f6be16c: Move Notifications to the v2 component API. The parts are now one
  `Notification` object (`Notification.Root`, `.Icon`, `.Title`, `.Description`,
  `.ActionTrigger`, `.CloseTrigger`, `.Context`, `.Center`) built on
  `createSlotRecipeContext`, so they take style props, `css` and `unstyled`.
  `NotificationCenter` takes `unstyled`, which removes the `toast` recipe styles
  from every toast, and direct `Notification` part children, whose props are
  applied to that part in every toast.

  The v1 names `NotificationParts`, `NotificationProvider`, `NotificationRoot`,
  `NotificationHeading` (now `Notification.Title`), `NotificationDescription`,
  `NotificationCloseTrigger` and `NotificationActionTrigger` still work, but are
  deprecated. The `toast` recipe's `jsx` list includes the new names.
- 32a5fa9: Fix missing CSS for a `colorPalette` that is only known at runtime,
  such as `<Box colorPalette={palette}>`, in apps that use `designSystem`.
  `createCerberusConfig` dropped the design system's `staticCss.css`, which
  generates every Cerberus palette. Your own `staticCss.css`, and the css from
  your presets, is now added to the design system's instead of replacing it.
  This adds about 25 KB of CSS (1.5 KB gzipped). If you added
  `colorPalette: ['*']` to `staticCss` as a workaround, you can remove it. If
  you use the Data Grid, upgrade `@cerberus-design/data-grid` as well: its own
  config dropped them too.
- da72eb0: Fix `createCerberusConfig` so preset themes are merged. The merge
  used an async `reduce`, so it always returned a Promise and no preset themes
  reached the config. It now uses a plain loop. String and Promise presets are
  skipped here, and Panda still resolves those itself.
- 32a5fa9: Fix `createCerberusConfig` so a preset passed as a Promise or by
  name, or nested in another preset, keeps its `staticCss.css`,
  `staticCss.themes` and `themes`. Panda merges the config last, so the lists it
  returned replaced the ones from any preset it couldn't read up front. You no
  longer need to await a preset before you pass it.
- 3ba521b: A new app with `designSystem: '@cerberus-design/react'` (or
  `/data-grid`) runs `panda codegen` again with only `@pandacss/dev` installed.
  The Cerberus preset named `@pandacss/preset-base` and `@pandacss/preset-panda`
  as strings, which Panda v2 resolves from your app, so codegen failed with
  `Cannot resolve entry module @pandacss/preset-base` unless you installed both.
  It now imports them: the design system's `dist/panda/preset.mjs` bundles them,
  and `@cerberus/panda-preset` on JSR lists them as dependencies. If you added
  either preset to your app only for this, you can remove it.
- 1f82ffc: Center Slider markers under the thumb at every value. The
  `markerGroup` slot was inset from the control by `--slider-marker-inset`, but
  Ark UI already places each marker with the same thumb-size correction as the
  thumb, so every marker except the middle one sat a few pixels off the thumb
  (up to 5px at the ends on the `lg` size). The group now spans the whole
  control, and the unused `--slider-marker-inset` variable is removed.
- 2004f39: Restore the `secondaryAction` palette on filled and outlined tags,
  which v1 had. `<Tag palette="secondaryAction">` renders the `tag` recipe's
  palette again, filled with `secondaryAction.bg.initial` and
  `secondaryAction.text.100`, and `TagRootProps` and `FilledTagProps` accept it.

  `secondaryAction` is now a Panda color palette. The theme's
  `colorPalette.include` listed `secondary-action.*`, which never matched the
  `secondaryAction` tokens, so every `secondaryAction` style built on
  `colorPalette` (Button, IconButton, closable and outlined tags, Tabs) had no
  colors. A filled closable tag with the `secondaryAction` palette, the default,
  uses `secondaryAction.text.100`, as in v1, since the palette has no
  `text.inverse`.

## 2.0.0

### Major Changes

- 7d8143d: Recipe `jsx` lists now name the v2.1 components, so Panda extracts
  responsive and conditional variant values from them again (for example
  `<Button.IconButton shape={{ base: 'square', md: 'circle' }}>`). Plain variant
  values were never affected: the preset's `staticCss.recipes: '*'`
  pre-generates them.

  Silent behavior changes:

  - The lists no longer name removed v1 components (`FieldRoot`, `SelectRoot`,
    `TableRoot`, `Caption`…). Responsive values on those names are no longer
    extracted.
  - Recipes whose public name is their capitalized key (`Accordion`, `Select`,
    `Tabs`…) drop their list and rely on Panda's default matching (`<Key>`,
    `<Key.Slot>`, `<KeySlot>`).

  New lists cover `Button.IconButton`, `Button.Group`, `Tag.Closable`,
  `Tag.Gradient`, `Field.InputGroup`, `DatePicker.InputGroup`, `Switch.*`,
  `Rating.*`, `RadioGroup.Radio` and `FileUpload`. `fileUploader` no longer
  lists `ConfirmModal`/`PromptModal`, which was a copy-paste bug.
- dfc5ef2: Migrate ecosystem to PandaCSS v2
- 256e9b6: Dialog, Popover, Tooltip and Menu now use the v2.1 compound API.
  Their anatomies have no root element: `X.Root` provides the state and recipe
  variants (like `size`) to every part and renders nothing. `<Dialog>`,
  `<Popover>` and `<Tooltip>` still render the same ready-made component (also
  available as `.El`); `<Menu>` is `Menu.Root`, as before.

  Breaking changes:

  - **Menu: `MenuContent` → `Menu.ContentGroup`** (content inside its
    positioner). `Menu.Content` is now the bare content. **`MenuTrigger` (which
    always rendered `asChild`) is removed: use `<Menu.Trigger asChild>`.**
    Without `asChild`, `Menu.Trigger` renders its own `<button>`.
  - **Dialog: `size` moves to `Dialog.Root` / `Dialog.RootProvider`.** It is a
    type error on `<Dialog>`. On `Dialog.Content` it still compiles but is now
    the CSS size utility (width and height), not the recipe variant.
  - Dialog: `DialogHeading` → `Dialog.Title` (`DialogHeadingProps` →
    `DialogTitleProps`). `DialogProvider` (an alias of Root) is removed. Ark's
    raw `DialogRootProvider` provides no Cerberus recipe context, so Cerberus
    parts inside it throw: use `Dialog.RootProvider`. `style` on `<Dialog>` is
    plain `CSSProperties`; set CSS variables with `css`.
  - Menu: `MenuGroupLabel` → `Menu.ItemGroupLabel`. `MenuContentProps` now types
    the bare content.
  - The standalone part exports are removed; use the compound members instead.
    - `DialogRoot`, `DialogTrigger`, `DialogBackdrop`, `DialogPositioner`,
      `DialogContent`, `DialogDescription`, `DialogCloseTrigger`,
      `DialogCloseIconTrigger`, `DialogContext` → `Dialog.Root`, `.Trigger`, …
      `.Context`
    - `PopoverRoot`, `PopoverTrigger`, `PopoverAnchor`, `PopoverPositioner`,
      `PopoverContent`, `PopoverArrow`, `PopoverArrowTip`, `PopoverTitle`,
      `PopoverDescription`, `PopoverCloseTrigger`, `PopoverHeader`,
      `PopoverBody`, `PopoverFooter` → `Popover.Root`, … `.Footer`
    - `TooltipRoot`, `TooltipTrigger`, `TooltipPositioner`, `TooltipContent`,
      `TooltipArrow`, `TooltipArrowTip` → `Tooltip.Root`, … `.ArrowTip`
    - `MenuRoot`, `MenuTriggerItem`, `MenuPositioner`, `MenuItem`,
      `MenuItemGroup`, `MenuIndicator`, `MenuSeparator` and every `Menu*El` →
      `Menu.Root`, `.TriggerItem`, `.Positioner`, `.Item`, `.ItemGroup`,
      `.Indicator`, `.Separator`
  - `DialogParts`, `PopoverParts` and `TooltipParts` are removed; the compound
    object replaces them. `PopoverBaseProps` is removed (use `PopoverProps`).
  - Recipe variants are set on Root and reach every part through context;
    individual parts (e.g. `Popover.Content`, `Dialog.Content`) no longer accept
    them. `size` on `Popover.Root` now actually reaches the content, header,
    body and footer.
  - Tooltip: `<Tooltip asChild>` is removed (it never had an effect).
    `positioning` is merged with the default `placement: 'top'` instead of
    replacing it.
  - `<Dialog>`, `<Popover>` and `<Tooltip>` treat direct part children (e.g.
    `<Popover.Content>`) as overrides of that part instead of rendering them
    inside.
  - panda-preset: the `dialog` recipe's `closeTrigger` slot is unstyled; the
    top-right placement moved to `Dialog.CloseIconTrigger`, so footer
    Close/Cancel buttons built on `Dialog.CloseTrigger` stay in place.

  New:

  - `Dialog.RootProvider`, `Popover.RootProvider`, `Tooltip.RootProvider` and
    `Menu.RootProvider` provide the recipe for `useX()` state; `X.Context`
    render props on all four.
  - `Menu.CheckboxItem`, `Menu.RadioItemGroup` and `Menu.RadioItem` (styled like
    items), `Menu.Arrow`, `Menu.ArrowTip`, `Menu.ContextTrigger`,
    `Menu.ItemIndicator`, `Menu.ItemText`, `Popover.Indicator`.
  - `Menu`'s `MenuSelectionDetails` type and Dialog's `OpenChangeDetails` type
    are still exported.
- cf80fb6: FileStatus is now a v2.1 compound with its own
  `@cerberus-design/react/file-status` module. `<FileStatus>` (also
  `FileStatus.El`) renders the same card as before, and it now takes direct part
  children: `FileStatus.Icon`, `.Info`, `.Name`, `.Progress`, `.StatusText` and
  `.Action`. A self-closing part patches its props; a part with children
  replaces its default content.

  Silent behavior changes:

  - The progress bar's `id` is now `progress:<id>`. Before, the card root and
    the progress bar both rendered `id`, a duplicate id.
  - The status text is a `<span data-part="status-text">` (still with
    `id="help:<file>"`) instead of a `Field.HelperText` wrapped in a
    `Field.Root`.
  - Every layer renders `data-scope="file-status"` and its `data-part`, and the
    root renders `data-status` (`todo`, `processing`, `done` or `error`) for
    status-specific styling.
  - Children of `<FileStatus>` that aren't parts now render at the end of the
    info column. Before, they were silently dropped.
  - An unknown `status` no longer throws while rendering the icon; it shows the
    waiting state.

  Breaking changes:

  - `@cerberus-design/react/file-upload` no longer exports `FileStatus`,
    `processStatus`, `FileStatusProps`, `FileBaseStatusProps`, `FileStatusKey`
    or `FileStatusActions`. Import them from `@cerberus-design/react`
    (unchanged) or `@cerberus-design/react/file-status`.
  - The `fileStatus` recipe's slots are now `root`, `icon`, `info`, `name` and
    `statusText`, which hold the styles the component used to inline. Its
    `status` variant is removed: it only styled the `icon` slot, which nothing
    rendered. `FileStatusVariantProps` no longer has `status`.

  New:

  - `FileStatus.Root`, `.Icon`, `.Info`, `.Name` and `.StatusText` primitives,
    and the `FileStatus.Progress` and `FileStatus.Action` abstractions. They
    work on their own too: `Progress`'s `id`, `label` and `now` are optional,
    and `Action` picks its icon, label and palette from `status`.
  - `status` also accepts the plain strings `'todo'`, `'processing'`, `'done'`
    and `'error'`.
  - `fileStatusAnatomy` from `@cerberus/panda-preset`.

### Patch Changes

- 2251680: Give the exported `size` utility an explicit `PropertyConfig` type so
  `@cerberus/panda-preset` passes JSR's slow-types check and publishes again.

## 1.9.0

### Minor Changes

- 8cced3d: Updates Button sizes and adds SplitButton variants

### Patch Changes

- 2725945: Support autocomplete styling
- 436cedd: The dialog styling has been updated to set the title's textStyle to
  heading-md, previously it was heading-lg.
- bf23183: Add zIndex layering to datePicker & select recipes

## 1.8.1

### Patch Changes

- 53ace97: Add focusRing to staticCss
- 0729d63: fixes focus ring for input recipe
- 07a2410: Update menu recipe to use z-index layering
- efb94d9: fix accessibility bugs for color contrast
- 03fa4ad: Update tokens: slider, switch & add page.text.static

## 1.8.0

### Minor Changes

- c378057: Force minor version from missed opportunity

## 1.8.0

### Minor Changes

- 93abefd: Add focus-related utilities to panda-preset

### Patch Changes

- d38326b: Force patch update to ensure 3.0 works

## 1.7.0

### Minor Changes

- c058e2e: Add Slider API and recipe

### Patch Changes

- 59206c1: Fix select recipe to remove focus on content slot
- 79f23bf: bump weekly deps
- 212fe1c: Dependency updates

## 1.6.0

### Patch Changes

- e17f2a9: Dependency update
- ec21994: Dependency Updates
- ee1ed7c: Update token values on certain palettes

## 1.5.0

### Minor Changes

- 6f0b035: Add "visibility" feature option to the DataGrid columns API and new
  "search" and "filter" icons to the Cerberus icons context.

### Patch Changes

- db81fe9: bump depedencies to latest
- 914a3be: Depedency updates
- a25eec3: Security Vuln dependency patches
