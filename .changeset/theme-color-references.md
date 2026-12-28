---
'@cerberus/tokens': patch
'@cerberus/preset-acheron-theme': patch
'@cerberus/preset-oceanus-theme': patch
---

Fix two light-mode colors that generated the token's name instead of a color, so browsers dropped the styles that used them (#2976).

- **Acheron:** `page.bg.300` is now `#fbeddb`. The track of an unchecked `Switch` and the fill of a disabled `Slider` were transparent.
- **Oceanus:** `secondaryAction.bg.active` is now `#b9bcca`. A filled `Button` or `IconButton` with the `secondaryAction` palette lost its background while pressed.
