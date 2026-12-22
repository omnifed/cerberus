# Changed behavior (guide §6) to search for

The codemod flags §6 cases it can see in one file. These are the ones it can't: the names exist in v1 and v2 and
mean different things, so nothing fails to compile. Search the files that import Cerberus for each. Labels as in
rules.md: **Fix** keeps v1's render, **Ask** needs a choice, **Report** goes on the visual check list.

Read the guide section (`<guide>#6-changed-behavior`) for the v1 and v2 code of each. Every Ask here comes with a
recommendation: give it with the question.

## Dialog

- `<Dialog>` used as the outer wrapper, around `Dialog.Trigger` (it throws "missing its Provider"): **Fix**. Wrap in
  `<Dialog.Root>` and move the trigger into the root, with `<Dialog>` holding only the content.
- `Dialog.CloseIconTrigger` with children: covered by a flag when the codemod saw it; otherwise **Fix**, remove the
  children to keep the icon.

## DatePicker

- `DatePicker.Input` outside `DatePicker.Control` (v1 `DatePickerInput` rendered the whole group): **Fix**, use
  `DatePicker.InputGroup`.

## Table

- `Table.Root` rendering `Table.Header`/`Table.Body` directly (thead/tbody inside a div): **Fix**, `Table`.
- `Table.Trigger` inside a `<form>`: it's `type="button"` now and doesn't submit. If the code relies on it submitting
  (an `onSubmit` that expects it), **Fix** with `type="submit"`, which keeps v1; otherwise nothing to do.

## Tabs

- `Tabs.List` (v1 object) without an indicator, which v1 added: **Fix**, `Tabs.ListGroup` (when the code is v1:
  see `v1-object-unknown` in rules.md).
- `Tabs.Tab`, `Tabs.Panel` left anywhere (MDX, string-built JSX): **Fix**, `Tabs.Trigger`, `Tabs.Content`.

## Menu

- `Menu.Content` with no `Menu.Positioner` around it (not placed next to its trigger): **Fix**, `Menu.ContentGroup`.
- `Menu.Trigger` around a button without `asChild` (a button in a button): **Fix**, add `asChild`.
- `Menu.Indicator` now has recipe styles: **Report**.

## Clipboard

- `Clipboard.Trigger` from the v1 `Clipboard` object (with its "Copy" tooltip): **Fix**,
  `Clipboard.TriggerWithTooltip`. Flat `ClipboardTrigger` was already raw: no change.
- `Clipboard.Indicator` from the v1 object: **Fix**, `Clipboard.CopyIndicator`.

## Field

- `Field.StatusIndicator` where v1 `FieldStatusIndicator` showed the invalid icon: **Fix**,
  `Field.StatusIndicatorWithIcon`. Make sure it's inside a `Field`, and drop an `aria-hidden={false}` that v1 ignored.
- `Field.ErrorText` rendered with possibly empty children: **Fix**,
  `{error && <Field.ErrorText>{error}</Field.ErrorText>}`.
- A `Field.Label` part on a required field: v1 `FieldLabel` appended "(required)", v2 `Field.Label` doesn't. The
  `<Field label required>` abstraction still adds it: leave those alone. **Ask** once for the whole app; recommend
  keeping v1's copy with a `<Field.RequiredIndicator>(required)</Field.RequiredIndicator>` child. Tests that look
  for "(required)" follow the answer.
- `Field.RequiredIndicator` without children (v2 renders `*`): same question, same recommendation.
- `Field.StartIndicator` with no children now renders a `span`: **Report** if layout depends on it.

## Pagination

- v1 top-level `PrevTrigger`/`NextTrigger` (now unstyled): **Fix**, `Pagination.PrevTriggerWithIcon`/
  `NextTriggerWithIcon`.
- `Pagination.ItemList`/`CompactList` given state as props: **Fix**, remove them; render inside
  `Pagination.Root` or `Pagination.RootProvider`.

## Tooltip

- `positioning` passed through a spread in a wrapper (`<Tooltip {...props}>`) with no `placement`: **Fix**, default
  `placement: 'bottom'` in the wrapper (v1 opened at Ark's `bottom`).

## Accordion

- `Accordion size="sm"`: the chevron is 16px now (v1: 24px). **Ask** once; recommend v2's 16px, which matches the
  `sm` design (keeping 24px takes an `<Accordion.ItemIndicator h="6" w="6" />` child on each item group).

## RadioGroup

- CSS or tests that select on `data-orientation="vertical"` / `aria-orientation="vertical"` for a horizontal group:
  **Fix**, `horizontal`.

## Tag

- Closable tags: new style (2rem, 1px border, ghost close button), `pending` shows a skeleton: **Report**.
- `data-palette` is set only when a palette is passed: **Fix** CSS or tests that relied on
  `[data-palette=secondaryAction]` by default.

## Carousel

- `Carousel.Root` (v1 object) with `showIndicators`, or a wrapper passing props to `Carousel.Root` with a spread when
  callers set `showIndicators`: **Fix**, `Carousel.El`.

## Button

- `Button.Root` that came from v1 `ButtonParts.Root` (with `pending`, `usage`, `shape`): **Fix**, `<Button>`.

## Slider

- `Slider.Marks direction`: **Fix**, set variants on the root.

## The `secondaryAction` palette

- `Button`, `IconButton`, `Tabs` with `palette="secondaryAction"`, and closable tags: they now render its colors
  (v1 never generated them). **Report**, with every site.

## Parts need their root

- A part rendered outside its root (`Select.Content` in a component used without `Select`, `Field.Label` outside a
  `Field`, story or test files that render a part alone): **Fix** by wrapping it in its root in that file, or in the
  story or test; if the part is shared and used under several roots, check each caller.

## Children are part overrides

- Every case is flagged by a `*-part-child` or `*-children` rule. Spreads the codemod couldn't see through: when a
  wrapper renders `<Abstraction {...props} />` and callers pass part children, handle them per rules.md.

## Not in the guide, but common

- Tests that query by v1 markup (`data-color-mode`, "(required)", `role` counts that change with added parts): update
  them to the v2 output, and say which ones in the hand-off.
