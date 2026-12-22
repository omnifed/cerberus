# Type errors after the migration

Run the type-check after the flags are fixed. Errors left in app code fall into these groups (guide §5 "Stricter
types" and "Type errors that aren't migration changes"). Errors that were already there on v1 aren't yours: list them.

## Stricter types: Fix

- **Variant props are responsive.** `ButtonProps['size']` is a `ConditionalValue`, so it can't be a `key` or a React
  child. Use the recipe's variant type: `ButtonVariant['size']` from `styled-system/recipes`.
- **`DialogProps` is the content's props.** No `size`, `open` or `onOpenChange`. Type the root with
  `DialogRootProps`; a wrapper that spreads props on `Dialog.Root` takes `DialogRootProps`.
- **`RadioProps` has only `size`.** Read `orientation` and other group variants from `RadioGroupRootProps`.
  `RadioGroup.Item` requires `value`.
- **`TagProps` is a union.** `TagProps['shape']` errors: use `FilledTagProps['shape']`.
- **Variants typed as `string`.** `size: string` isn't assignable: type it as the recipe's variant.
- **`style` with CSS variables.** Use the `css` prop: `css={{ '--dialog-content-min-h': 'auto' }}`.

## Props v1 typed loosely: Fix, keeping what v1 did

v1's primitive props had an index signature, so any prop compiled. v2 types every prop, so tsc finds props that
never worked. Before you change one, check what v1 did with it, and keep that: usually, delete it.

**v1 ignored it** (delete it): misspelled Ark props such as `lazyMounted` (Ark's is `lazyMount`: add it only if
the person wants lazy mounting); `lazyLoad`, `unMountOnExit` on the Dialog root (Ark's are `lazyMount`,
`unmountOnExit`: only add them if the person wants that behavior, it changes mounting); `asChild`, `placement` on
`Tooltip` (for a placement, `positioning={{ placement }}` changes the render: Ask); `css` on `Popover` (v1 put it on
an element that doesn't render: delete); `resize={false}` on `Textarea`; `className={datePicker()}` on
`DatePicker.Content`; a `size` on `DialogProvider` the recipe doesn't have.

**v1 passed it to the DOM** (delete it, or move it where it works): `htmlFor`, `name`, `autoComplete` on `Field`
(move `name`/`autoComplete` to the input); `label` on `Input` or `Select` (no label rendered: deleting keeps v1;
**Ask** whether they want a real label, which changes the render); `type` on `NumberInput`; `kind`, `buttonType` on
`Switch`; `disabled` on `Combobox.ItemText`; `disabled` on a closable `Tag`.

**v1 used it, typed as anything** (fix the value): a `<Dialog size>` with no recipe value (`"30%"` → `size="auto"`
renders the same; for a width, `w="30%"`); `indicatorPlacement="before"` → `start`/`end` matching what rendered
(v1 matched no styles: check); `defaultValue="All"` on `Select` → `['All']`; `tabIndex="-1"` → `{-1}`; a
`Rating` `value` as a number; an `Input` `value` as a string; callback parameters now typed (convert or narrow
the value, the way the code already assumed); `onChange` on `RadioGroup.Root` reading
`event.currentTarget.value` (always `undefined` in v1: use `onValueChange`, and **Ask** if the handler did
something visible, since it now works); `<Collapsible.Root value={collapsible}>` → `Collapsible.RootProvider` (the
hook now connects: **Ask** if anything reads it).

## Anything else

- A name that doesn't exist: check the codemod missed a rename (guide §5 table). Fix, and tell the person so it can
  be reported to Cerberus.
- A Panda type (`styled-system/*`): rules.md §2.
- Not from Cerberus or Panda at all: not yours. List it if it appeared only after the install (a dependency's major
  bump), otherwise leave it.
