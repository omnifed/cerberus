---
'@cerberus-design/react': minor
---

`SplitButton` now passes `unstyled` to every part. Before, `<SplitButton unstyled>`
removed the recipe styles from the action button only, and the group and the
menu trigger stayed styled.

The `SplitButton` menu now renders after the button group instead of inside it.
The group is a stacking context, so the menu was hidden behind positioned
elements that come after the button on the page. The menu is not portalled, so
inside a `Dialog` it still renders in the dialog's content.
