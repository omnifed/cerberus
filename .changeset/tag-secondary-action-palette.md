---
'@cerberus/panda-preset': patch
'@cerberus-design/react': patch
---

Restore the `secondaryAction` palette on filled and outlined tags, which v1
had. `<Tag palette="secondaryAction">` renders the `tag` recipe's palette
again, filled with `secondaryAction.bg.initial` and `secondaryAction.text.100`,
and `TagRootProps` and `FilledTagProps` accept it.

`secondaryAction` is now a Panda color palette. The theme's
`colorPalette.include` listed `secondary-action.*`, which never matched the
`secondaryAction` tokens, so every `secondaryAction` style built on
`colorPalette` (Button, IconButton, closable and outlined tags, Tabs) had no
colors. A filled closable tag with the `secondaryAction` palette, the default,
uses `secondaryAction.text.100`, as in v1, since the palette has no
`text.inverse`.
