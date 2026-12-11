---
'@cerberus-design/react': patch
---

`useTheme` (and `ThemeProvider`) now applies the color mode to the page.
`updateMode('dark')` replaces the `light`, `dark` or `system` class on
`<html>`, which is how v2 color modes are set. In 2.0.0 it only stored the
mode, so the page didn't change.
