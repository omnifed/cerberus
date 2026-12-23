---
'@cerberus-design/react': minor
'@cerberus/panda-preset': minor
'@cerberus-design/codemod': patch
---

Add `Steps`, which guides people through a task that has an order. `Steps.ItemGroup` renders a numbered step that turns into a check when it's done. It supports a vertical orientation, a `linear` mode, a progress bar and the action palettes, and a horizontal list shows only the current step's title in a narrow space.

The codemod's check for parts outside their root knows the `Steps` parts.
