---
'@cerberus-design/codemod': patch
---

Keep the v1 render of recipe variants. v1 styled each slot with the variant of
the element that rendered it, and v2 applies the root's to every part, so:

- A variant v1 ignored is dropped: `size` on `DialogProvider`, `DialogRoot`
  and `DialogParts.Root` (any value), `effect` on `CollapsibleRoot`, `size` on
  `Field`, `FieldRoot` and `RadioGroupRoot`, `palette` on `RatingRoot`, any
  variant on a v1 `*RootProvider`, and a variant on a part whose slot it
  doesn't style. `<DialogProvider size="sm"><Dialog size="lg">` becomes
  `<Dialog.Root size="lg">` with no flag.
- A part's variant moves to the root when every slot it styles had the same
  value in v1: `Dialog.Content` and `Select.Content` `size` (v2 read it as
  Panda's width and height), and `Field.Input`, `Fieldset.Legend` and
  `.HelperText`, `PinInput.Input`, `RadioGroup.ItemControl` and `.ItemText`
  and `Rating.Item`. Parts styled with different values are flagged
  `variant-root-conflict`, and a part with no root in the same JSX
  `variant-root-missing`.

A string in braces that the codemod moves is written plainly: `size={'md'}`
and ``size={`md`}`` become `size="md"`. A value that a JSX string would read
differently (a backslash, a line break, an `&` or both quotes) keeps its
braces.
