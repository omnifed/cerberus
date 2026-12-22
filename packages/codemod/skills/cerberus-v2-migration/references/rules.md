# Flag rules

Every rule the codemod can write into a `TODO(cerberus-v2)` comment, by guide section. The flag's own `message`
says what to do at that site; this file says how to settle it and when to stop and ask.

Labels (see SKILL.md, "keep what v1 rendered"):

- **Fix**: one v2 form keeps v1's render. Fix it, delete the TODO.
- **Fix + check**: fix it, delete the TODO, and list the site as a visual check.
- **Ask**: needs the person's choice. Collect, ask once per rule, then fix as they say.
- **Report**: leave the TODO and list it.

A rule id the codemod has retired can still be in old TODOs: `tag-filled-secondary-action` (filled tags take
`secondaryAction` again): **Fix**, delete the TODO, no code change.

## §2 Panda config

### `panda-spec-file`: Fix

An import of a v1 spec file (`styled-system/specs/recipes.json`, `patterns.json`, `tokens.json`…). Panda v2 writes one
`styled-system/specs/design-system.json` with `panda codegen --spec`.

1. Run `npx panda codegen --spec` and open `styled-system/specs/design-system.json`. Read its shape: don't assume it.
   Recipe variants are under `recipes.<name>.variants.<variant>.values` (slot recipes under `slotRecipes`).
2. Rewrite the import to `design-system.json` and the reads to the new shape. v1's `recipes.json` had recipes and
   slot recipes in one `data[]` list; v2 splits them into `recipes` and `slotRecipes`, so look in both. Some v1
   recipes are split in v2 (v1 `tag` is `tag`, `gradientTag` and `closableTag`): read the one that has the variant.
3. Retype the values with the recipe's variant type: `ButtonProps['shape'][]` → `ButtonVariant['shape'][]` from
   `styled-system/recipes`. A props type is responsive in v2, so it fails as a `key` or a child.
4. v2's recipes can have other values than v1's (Button shapes, say). That's expected: use v2's, and list the
   site as a visual check.
5. If the app runs `panda codegen` in a script (`prepare`, `codegen`), add `--spec` there too, or the file won't
   exist on a fresh install.

### `mjs-path-unconfirmed`, `mjs-path-extension`: Fix

A `styled-system` path with `.mjs`. Read `outExtension` from the Panda config that writes that `styled-system` folder
(a shared config, an `extends`). Point the path at the extension Panda v2 writes (`.js` by default), then
`panda codegen --clean` and check the file exists.

### `css-properties-type-removed`, `csstype-import-removed`, `prop-type-import-removed`, `token-category-type-removed`, `styled-system-type-removed`: Fix

Types Panda v2 moved or removed. Use the replacement the message names, all from `styled-system/types` unless it says
otherwise: `PropertyValueMap['<property>']` for CSS values, `SystemProperties['<prop>']` for style-prop values with
tokens, `SystemStyleObject` for style objects, a union or `keyof Tokens` for token categories. Check the export
exists in the generated `styled-system/types` before you use it. Type-check.

## §4 Theme and styling

### `color-mode-string`, `color-mode-dataset`, `color-mode-selector`, `color-mode-html`, `color-mode-class-name`: Fix

v2 color modes are classes: `light`, `dark`, `system` (no `data-color-mode`).

- Attribute in HTML: `class="dark"`, merged into any existing `class`.
- `el.dataset.colorMode = mode`: `el.classList.remove('light', 'dark', 'system'); el.classList.add(mode)`. A read
  (`dataset.colorMode`) becomes a check of the class list. `delete dataset.colorMode` removes the classes.
- CSS `[data-color-mode=dark]` → `.dark`; a selector with no value (`[data-color-mode]`) means "any mode":
  `:is(.light, .dark, .system)`.
- JSX `data-color-mode`: add the mode to the `className` that renders (with `cx` from `styled-system/css` when
  className is computed), including when a spread could set `className`: merge them.
- Strings (tests, constants, `querySelector`): use the class form (`'.dark'`, `classList.contains('dark')`).
- A value that isn't `light`, `dark` or `system` (`high-contrast`): **Ask**. v2 has no such mode class; it may be a
  theme (`_themeCerberus` style) instead.
- A test that asserts `data-color-mode`: update it to assert the class.

### `factory-unconfirmed`, `factory-clash`, `factory-reexport`: Fix

The Panda JSX factory is `styled` in v2. Find the Panda config that writes this `styled-system` folder. If it sets
`jsxFactory: 'cerberus'`, see `factory-config-kept`. Otherwise rename `cerberus` → `styled` and `HTMLCerberusProps` →
`HTMLStyledProps` in this file (alias `styled` on import if the name is taken). For a re-export, fix the files that
import `cerberus` from it the same way.

### `factory-config-kept`: Ask

The app's Panda config sets `jsxFactory: 'cerberus'` on purpose. Recommend removing it and renaming to `styled`
everywhere (that also frees `cerberus` for the React factory from `@cerberus-design/react`). If they keep it, leave the
TODOs and list them.

### `preset-options`: Fix for fonts, Ask otherwise

v2 has no preset options. For font options, set `--font-body` and `--font-mono` where the app loads its fonts
(`next/font` `variable`, a global CSS rule on `:root`/`html`). Any other option: Ask, with what it did in v1.

### `text-as-dynamic`: Fix

`<Text as={x}>` with a non-literal. If `x` has a known set of element names, use
`const Tag = cerberus[x]` (`cerberus` from `@cerberus-design/react`) and render `<Tag>`. Keep the other props.
Type-check: `x` must be typed as the element names.

### `text-cerberus-clash`: Fix

Import `cerberus` from `@cerberus-design/react` under another name (`cerberus as c`), or rename the local binding if
it's file-private, then use `<c.h1>` as `text-as-dynamic`.

## §5 Component namespaces and types

### `namespace-clash`, `rename-clash`: Fix

The v2 name is taken in this file. Rename the local binding (or the app's own export, if it's local to the file)
and finish the codemod's rename: `Thead` → `Table.Header`, and merge into the existing namespace import.

### `factory-type-removed`: Fix, or Ask

`CerberusProps<T, P>`, `CerberusPrimitiveProps<P>`… Use the props of the element it typed:
`ComponentProps<typeof cerberus.div>` (with `cerberus` from `@cerberus-design/react`) or `HTMLStyledProps<'div'>`
from `styled-system/jsx`, intersected with the app's own props; `PropsWithChildren<P>` plus `JsxStyleProps` for
`CerberusPrimitiveProps<P>`. Read the uses to find the element; if nothing says which element it is, Ask.
Type-check.

### `pagination-trigger-props-removed`, `parts-value-type-removed`: Fix

Use the type the message names (`PaginationPrevTriggerWithIconProps`, `typeof Table`).

### `file-upload-content-removed`: Fix

Replace `FileUploadContent` with a `div` whose `className` is `fileUploader().label` (from `styled-system/recipes`),
keeping its children and props. Check the recipe and slot exist in the generated recipes.

### `avatar-context-removed`: Fix, or Ask

Replace `useAvatarContext` with `useAvatar()` and render `Avatar.RootProvider value={avatar}` where the context came
from. If the hook is read deep in a tree you'd have to restructure: Ask.

## §6 Changed behavior

### Children v1 ignored: Fix

`dialog-close-icon-trigger-children`, `field-status-indicator-children`, `clipboard-indicator-children`,
`clipboard-copy-text-children`, `date-picker-calendar-children`, `circular-progress-children`,
`progress-bar-children`, `select-option-children`, `file-uploader-children`, `pagination-list-props`.

v1 dropped these children or props, so removing them keeps the v1 render. Check the spread next to them too
(`{...props}`): if it can carry `children`, pull `children` out of it before the spread. Exceptions:

- The children are clearly meant to show (custom copy text, a custom icon, a label that differs from
  `item.label`): **Ask**. Keeping them changes the render; it may be what they wanted all along.
- `file-uploader-children` where the children replace the preview list: `showPreview={false}` (the message says so).
- `pagination-list-props`: remove the state props, and make sure it renders inside `Pagination.Root` or
  `Pagination.RootProvider`.

### Guide has the v2 form: Fix

- `menu-trigger-value`: render `<Menu.Trigger asChild {...props} />` where `MenuTrigger` was used as a value.
- `menu-content-positioner`: move the positioner's props onto an empty `<Menu.Positioner />` inside
  `Menu.ContentGroup`, and its children into `Menu.ContentGroup`.
- `dialog-part-child`: keep the `Dialog.Backdrop`/`Dialog.Positioner` self-closing with its props; move its children
  into `<Dialog>`.
- `table-root-part-child`, `table-root-value`: `<Table.Root caption>` → `<Table caption>`. A direct caption child
  becomes the `caption` prop (as a string, or as a `Table.Caption` child if it has markup); a direct `Table.Table`
  child means the app wants the wrapper: `Table.Root` around `Table.Table`.
- `tabs-list-indicator`: keep one indicator. `Tabs.ListGroup` with the indicator's props on a self-closing
  `<Tabs.Indicator />`, or `Tabs.List` with the app's own indicator alone. Prefer the one that keeps the indicator's
  custom props.
- `tooltip-part-child`: wrap the trigger content in an element: `<Tooltip.Trigger asChild><button type="button">…
  </button></Tooltip.Trigger>`, carrying the trigger's props onto the button. An existing focusable child (a
  `Button`, `IconButton`, link) needs no extra button.
- `field-label-hide-label`: a `hideLabel` that is `true` → `srOnly` (a literal: Panda can't read a variable). A
  variable: render `srOnly` and visible labels in a conditional, or pick one with the person if it's always one way.
- `slider-thumbs-usage`: move `usage` to the `Slider` root.
- `slider-part-child`: v1 rendered it above the control. Move it out of `<Slider>` (before it, in the same
  wrapper) to keep it there.
- `pagination-part-child`: v1 rendered it as an extra element before the list. Move it outside `<Pagination>`.
- `file-uploader-part-child`, `option-group-label-child`, `combobox-item-group-label-child`,
  `combobox-item-indicator-child`: keep one label or indicator (the prop, or the child) as the message says; with
  part children of `FileUploader`, keep the v1 order by moving the extra parts outside.
- `tooltip-positioning-placement`: trace `positioning` to where it's built and add `placement: 'bottom'` when it has
  none (v1 opened at Ark's `bottom`). If it comes from callers, fix each caller, or default it in the wrapper.

### Part children that move: Fix + check

`field-part-child`, `popover-part-child`, `select-part-child`, `combobox-part-child`, `avatar-part-child`.

v1 rendered these children in place; v2 reads them as parts. Use the abstraction's props (`label`, `helperText`,
`errorText`, `trigger`, `startIcon`, `fallback`/`src`/`alt`), or the part child only for its props, as the message
says. Keep the ids the app set: a `Field` links its own label and input, so move explicit ids to
`<Field ids={{ control: 'email', helperText: 'email:help' }}>` and drop the input's `id` and the label's `htmlFor`.
Where v1's layout can't be kept exactly (a label after the input, a heading inside the dropdown): **Ask**.

### Layout v2 can't match: Ask

- `admonition-part-child`: v1 nested a heading inside the description; v2 puts it above. Usually what they wanted;
  ask before changing copy structure.
- `marquee-part-child`: an `Edge` child renders only with `edges`; a `Viewport` child loses its children.

### `v1-object-unknown`: Fix, or Ask

`Tabs`, `Table`, `Carousel` or `Clipboard` member that could be either version. Look at the checkpoint before the
codemod (`git log`, `git show <commit>:<file>`) and the app's v1 `package.json`. A type error on a prop only v1 had
(`showIndicators` on `Carousel.Root`) is strong evidence too. If this code existed on v1, apply the
v1 → v2 rename the message names (`Tabs.List` → `Tabs.ListGroup`, `Carousel.Root` → `Carousel.El`,
`Table.Root` → `Table`, `Clipboard.Trigger` → `Clipboard.TriggerWithTooltip`). If it was written for v2: delete the
TODO only. Can't tell: Ask.

### `variant-root-missing`: Fix

A variant (`size`, `palette`, `usage`, `effect`) moved to the root, and the root isn't in the same JSX. Find the root
across components: the caller that renders `Dialog.Root` around this `Dialog`, say. Move the variant there, or add a
prop to the component that renders the root and pass it through. If several callers use the component, each gets the
value this site had. Don't leave `size` on a part: it's Panda's width-and-height style prop there.

### `variant-root-conflict`: Ask

The root and the part, or two parts, set different values. v2 has one value per component. Show both and what each
styled in v1; recommend the one that styles the most visible part.

## §7 Prop and variant changes

### `accordion-item-group-value`: Fix

Add a `value` unique within its `Accordion`: a slug of the heading, or the key it's rendered with. If the `Accordion`
has `defaultValue` or `value` that refers to items by index or heading, keep them matching.

### `admonition-icon`: Fix

Move the icon into an `<Admonition.Indicator>` child, rendered only when there's an icon (the message explains why).

### `circular-progress-bg-style`: Fix

`bgStyle` → `usage`: `filled` or `transparent`, matching what v1's value drew.

### `file-status-variant`: Fix

Remove `status` from the `fileStatus` recipe call; the root sets `data-status`. Style `[data-status=…]` if the app
styled by status.

### `tag-closable-shape`: Fix + check

Remove `shape` from the closable `Tag`: v2 closable tags have one shape, from the closable Tag design. List it as a
visual check (v1 drew the shape it was given).

### `tag-closable-palette`, `tag-palette-dynamic`: Fix, or Ask

Closable tags take `secondaryAction`, `page` or `danger`.

- `page`: v1 rendered a closable `page` tag as `secondaryAction`, so use `secondaryAction` (Fix). Mention `page` (new,
  neutral) in the hand-off as an option they may want.
- `info`, `success`, `warning`: v1 drew them in that palette, and v2 has no such closable tag: **Ask** (usually
  `secondaryAction`, or `danger` for a warning; `page` when `secondaryAction` would match a tag next to it).
- Dynamic: trace the values to their source, then render literal palettes: one `<Tag>` per palette in a
  conditional (`status === 'danger' ? <Tag palette="danger" …> : <Tag palette="secondaryAction" …>`). The codemod
  flags every closable tag whose palette isn't a literal, so a mapped expression is flagged again on the re-run.
  Map `page` as above; Ask about the others.

### `tag-gradient-usage`: Ask

Gradient tags take only `usage="outlined"` in v2. A filled gradient tag has no v2 form: ask whether to use the
outlined gradient tag, or a filled tag with a palette instead. If the usage comes from a spread and is never
`filled` in practice, set `usage="outlined"` and delete the TODO (Fix). An exported wrapper with no callers can't
be checked: Ask. In a list or demo that maps over usages,
outlined-only can leave duplicates: dedupe them, and list the layout as a visual check.
