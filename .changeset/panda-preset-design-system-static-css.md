---
'@cerberus/panda-preset': patch
'@cerberus-design/data-grid': patch
---

Fix missing CSS for a `colorPalette` that is only known at runtime, such as `<Box colorPalette={palette}>`, in apps that use `designSystem`. `createCerberusConfig` dropped the design system's `staticCss.css`, which generates every Cerberus palette. Your own `staticCss.css`, and the css from your presets, is now added to the design system's instead of replacing it. This adds about 25 KB of CSS (1.5 KB gzipped). If you added `colorPalette: ['*']` to `staticCss` as a workaround, you can remove it. If you use the Data Grid, upgrade `@cerberus-design/data-grid` as well: its own config dropped them too.
