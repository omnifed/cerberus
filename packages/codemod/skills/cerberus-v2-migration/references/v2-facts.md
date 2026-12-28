# Cerberus v2 facts

Checked against the package this came with. `C.x` below is `import { C } from '@cerberus-design/react'`.

## Tag

`<Tag>` is one of three tags, chosen by its props. No tag has an `action` palette.

| Kind     | When       | Palettes                                                                    | Other props               |
| -------- | ---------- | --------------------------------------------------------------------------- | ------------------------- |
| closable | `onClick`  | `secondaryAction` (default), `page`, `danger`                               | no `shape`, no `gradient` |
| gradient | `gradient` | none                                                                        | `usage`, `shape`          |
| filled   | neither    | `page` (default), `info`, `success`, `warning`, `danger`, `secondaryAction` | `usage`, `shape`          |

A gradient tag is filled with its gradient. `usage="outlined"` makes the gradient its border.

`TagProps` is their union, so `TagProps['shape']` fails: use `FilledTagProps['shape']`. A wrapper that spreads its props
on a gradient tag takes `GradientTagProps`, not `TagProps`. A filled tag never needs `onClick`.

## Runtime palettes

`colorPalette={palette}` with a value only known at runtime works for every Cerberus palette from 2.1. On 2.0.0 with
`designSystem` it has no CSS: upgrade, or add `staticCss: { css: [{ properties: { colorPalette: ['*'] } }] }`. The app's
own palette also needs `theme.extend.colorPalette.include: ['<name>.*']`. Don't rewrite a runtime palette as a map of
class names or a `cva`.

## Types

- A component's variant props are responsive, so they can't be a `key` or a child. The plain values are in the recipe's
  type, from `styled-system/recipes`: `ButtonVariant['size']`, `TagVariant['palette']`, `DialogVariant['size']`.
- `DialogProps` is the content's props. `open`, `onOpenChange`, `size`, `lazyMount` and `unmountOnExit` are on
  `DialogRootProps`.
- `RadioProps` has only `size`. The group's are on `RadioGroupRootProps`. `RadioGroup.Item` requires `value`.
- From `styled-system/types`: `SystemProperties`, `PropertyValueMap`, `SystemStyleObject`, `ConditionalValue`,
  `JsxStyleProps`, `HTMLStyledProps`.
- CSS variables go in `css`, not `style`: `css={{ '--dialog-content-min-h': 'auto' }}`.

## Raw parts and the ones with Cerberus's extras

v1 name → v2 name with the same render.

- `DialogProvider` → `Dialog.Root`, around `Dialog`
- `DatePickerInput` → `DatePicker.InputGroup`
- `FieldStatusIndicator` → `Field.StatusIndicatorWithIcon`, inside a `Field`
- `Tabs.List` of v1 → `Tabs.ListGroup`
- `MenuContent` → `Menu.ContentGroup`
- `Clipboard.Trigger` of v1 → `Clipboard.TriggerWithTooltip`
- `Clipboard.Indicator` of v1 → `Clipboard.CopyIndicator`
- `Carousel.Root` of v1 → `Carousel.El`
- `PrevTrigger` → `Pagination.PrevTriggerWithIcon`
- `NextTrigger` → `Pagination.NextTriggerWithIcon`
- `Table.Root` of v1 → `Table`
- `ButtonParts.Root` → `Button`

`Field` builds the label, the input's row and the helper text from its props and its part children, in its own order.
`Field.Root` renders children where they are. `<Field label required>` adds "(required)"; a `Field.Label` alone doesn't.

## Type errors, by what v1 did

v1's props accepted any name, so v2's types find props that never worked. Keep what v1 did:

- **v1 ignored it: delete it.** `lazyMounted`, `lazyLoad` and `unMountOnExit` on a dialog; `asChild` and `placement` on
  `Tooltip`; `css` on `Popover`; `resize={false}` on `Textarea`; `className={datePicker()}` on `DatePicker.Content`.
- **v1 put it on the DOM, where it did nothing: delete it, or move it to the input.** `htmlFor`, `name` and
  `autoComplete` on `Field`; `label` on `Input` or `Select`; `type` on `NumberInput`; `kind` and `buttonType` on
  `Switch`; `disabled` on `Combobox.ItemText` or a closable `Tag`.
- **v1 used it, typed as anything: correct the value.** `defaultValue="All"` on `Select` → `['All']`; `tabIndex="-1"` →
  `{-1}`; `Rating` takes a number, `Input` a string; a dialog `size` that isn't in the recipe → `size="auto"`, with the
  width as `w`; `indicatorPlacement="before"` → `"start"`.
- `onChange` on `RadioGroup.Root` that reads `event.currentTarget.value` got `undefined` in v1: use `onValueChange` and
  its `value`.
- `<Collapsible.Root value={collapsible}>` → `<Collapsible.RootProvider value={collapsible}>`.
- A callback parameter that is now typed: convert or narrow the value the way the code already assumed.
- Not from Cerberus or `styled-system`: the app's own. Fix it only if the upgrade caused it.
