---
'@cerberus-design/react': minor
---

`unstyled` on a compound component now removes the recipe styles from every part, not only the root. `<PinInput unstyled />`, `<Tabs.Root unstyled>` and `<Dialog.Root unstyled>` (portalled parts included) now render without any Cerberus recipe classes. Pass `unstyled={false}` to a part to keep its styles, or `unstyled` to a single part to remove only that part's styles, as before. Other compound components rendered inside an unstyled tree keep their styles.
