# TODO rules

What a TODO's own message doesn't say. **Fix**: do it. **Fix + check**: do it, and name the spot in your last message.
**Ask**: a choice, unless this says how to keep v1. A "Fix" that would change the look is a choice too.

## Panda and styling

### `panda-spec-file`: Fix

Run `panda codegen --spec`, and add `--spec` to the app's own codegen script. Read
`styled-system/specs/design-system.json`: variants are at `recipes.<name>.variants.<variant>.values`, slot recipes under
`slotRecipes`. v1 had both in one `data[]`. v1's `tag` is now `tag`, `gradientTag` and `closableTag`.

### Paths: Fix

`mjs-path-unconfirmed`, `mjs-path-extension`: use the extension in the Panda config's `outExtension`, else `.js`.

### `styled-system-alias`: Fix

Cerberus v2 imports `styled-system/css`, `jsx`, `jsx/factory`, `patterns` and `recipes`. Turbopack `resolveAlias`:
`'styled-system/*': './styled-system/*'`, with the `/*` on both sides. With `outExtension: 'mjs'`, one alias for each path
instead. webpack and Vite: `'styled-system'` and the folder's absolute path. Run the build: `tsc` doesn't read these.

### `d-style-prop`: Fix + check

`d` is the SVG path property. If the value is a display, rename it to `display`. Follow an object to where it's used first.
On a component that draws a `path`, leave it and remove the TODO. The element may not have had that display in v1.

### `cssgen-done-return`: Fix

Panda v2 ignores the CSS the hook returns. Move the same change to a PostCSS plugin after `@pandacss/dev/postcss`, or to a
script after `panda cssgen`, whichever makes the app's CSS. Give Next.js an absolute path to a local plugin:
`[path.join(process.cwd(), 'postcss-app-url.cjs')]: {}`. Remove the hook, and check the built CSS for the change.

### Types Panda moved: Fix

`css-properties-type-removed`, `csstype-import-removed`, `prop-type-import-removed`, `token-category-type-removed`,
`styled-system-type-removed`. From `styled-system/types`: `SystemProperties['color']` for a style prop's value,
`PropertyValueMap['color']` for a CSS value, `SystemStyleObject` for a style object.

### Color modes: Fix

`color-mode-string`, `color-mode-dataset`, `color-mode-selector`, `color-mode-html`, `color-mode-class-name`. The mode is
a class: `light`, `dark` or `system`. `[data-color-mode]` with no value is `:is(.light, .dark, .system)`. Merge computed
class names with `cx`. A constant that names the attribute: change its reads and writes to the class list too. Another
mode (`high-contrast`) has no class in v2: that one is a choice.

### Factory names: Fix

`factory-unconfirmed`, `factory-clash`, `factory-reexport`: Panda's factory is `styled`, its props `HTMLStyledProps`. In
a re-export, fix the files that import it too.

### `factory-config-kept`: Ask

The config sets `jsxFactory: 'cerberus'`. Recommend removing it and renaming to `styled`.

### `preset-options`: Fix

Fonts: set `--font-body` and `--font-mono` where the app loads them. Any other option is a choice.

### Text: Fix

`text-as-dynamic`: `const Tag = cerberus[as]`, with `as` typed as the element names. `text-cerberus-clash`: import
`cerberus` from the React package under another name.

## Names and types

### Clashes: Fix

`namespace-clash`, `rename-clash`: rename the app's local name, then finish the rename the message gives.

### `factory-type-removed`: Fix

`CerberusPrimitiveProps<P>` was `P` with children and style props: `PropsWithChildren<P & JsxStyleProps>`.
`CerberusProps<T, P>`: `ComponentProps<typeof cerberus.div>` for the element it's used on.

### Removed names: Fix

`pagination-trigger-props-removed`, `parts-value-type-removed`: the type in the message. `file-upload-content-removed`:
a `div` with `className={fileUploader().label}`. `avatar-context-removed`: `useAvatar()` with `Avatar.RootProvider`.

### `v1-object-unknown`: Fix

Decide by the code before the codemod (`git show HEAD:./<file>`): on v1, do the rename in the message. Written for v2,
only delete the TODO.

## Parts and children

### Children v1 ignored: Fix

`dialog-close-icon-trigger-children`, `field-status-indicator-children`, `clipboard-indicator-children`,
`clipboard-copy-text-children`, `date-picker-calendar-children`, `circular-progress-children`, `progress-bar-children`,
`select-option-children`, `file-uploader-children`, `pagination-list-props`. Delete them: v1 never showed them. Take
`children` out of a spread next to them too.

### Moved in v2: Fix

`menu-trigger-value`, `menu-content-positioner`, `dialog-part-child`, `table-root-part-child`, `table-root-value`,
`tabs-list-indicator`, `slider-thumbs-usage`, `slider-part-child`, `pagination-part-child`, `file-uploader-part-child`,
`option-group-label-child`, `combobox-item-group-label-child`, `combobox-item-indicator-child`. Do what the message says.
What v1 rendered next to the component goes outside it.

### `tooltip-part-child`: Fix

`<Tooltip.Trigger asChild>` around one focusable element, with the trigger's props on it.

### `tooltip-positioning-placement`: Fix

Add `placement: 'bottom'` where `positioning` is built. v1 opened at the bottom.

### `field-label-hide-label`: Fix

`srOnly`, as a literal: Panda can't read a variable, so render both forms in a conditional.

### Parts v1 rendered in place: Fix + check

`field-part-child`, `popover-part-child`, `select-part-child`, `combobox-part-child`, `avatar-part-child`. To keep v1's
layout, build it from the raw parts: `Field.Root` instead of `Field` renders its children where they are. Ids the app
sets go on the root: `<Field.Root ids={{ control: 'email', helperText: 'email:help' }}>`. Only if no v2 form keeps the
order is it a choice (`field-label` scene).

### Layout v2 can't match: Ask

`admonition-part-child`: v2 puts the heading above the text (`admonition-heading` scene). The raw parts keep v1's order:
offer them as `kept`. `marquee-part-child`: a `Viewport` child loses its children; `Edge` shows only with `edges`.

### `variant-root-missing`: Fix

The variant belongs on the root, which another component renders. Find it, and set the variant there or pass it
through as a prop. `size` on a part means width and height in v2: never leave it. A component that only renders parts:
its callers' roots each get the value.

### `variant-root-conflict`: Ask

Two values, and v2 has one. Recommend the one on the part people see most.

## Prop changes

### Small ones: Fix

`accordion-item-group-value`: a `value` unique in its `Accordion`, matching any `defaultValue`. `admonition-icon`: an
`Admonition.Indicator` child, rendered only with an icon. `circular-progress-bg-style`: `usage="filled"` or
`"transparent"`. `file-status-variant`: drop `status`, and style `[data-status=…]`.

### `tag-closable-shape`: Fix + check

Delete `shape`: closable tags have one shape.

### `tag-closable-palette`, `tag-palette-dynamic`: Fix

Closable tags take `secondaryAction`, `page` or `danger`. v1 drew `page` as `secondaryAction`. A dynamic palette: one
`<Tag>` per literal palette, in a conditional. The codemod asks about `info`, `success` and `warning`.

### `tag-gradient-usage`: Ask

The codemod asks this one. A gradient tag is filled unless it says `usage="outlined"`: to keep v1's look, drop
`usage="filled"`.
