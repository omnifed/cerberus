---
'@cerberus/panda-preset': patch
'@cerberus-design/react': patch
'@cerberus-design/data-grid': patch
---

A new app with `designSystem: '@cerberus-design/react'` (or `/data-grid`) runs `panda codegen` again with only `@pandacss/dev` installed. The Cerberus preset named `@pandacss/preset-base` and `@pandacss/preset-panda` as strings, which Panda v2 resolves from your app, so codegen failed with `Cannot resolve entry module @pandacss/preset-base` unless you installed both. It now imports them: the design system's `dist/panda/preset.mjs` bundles them, and `@cerberus/panda-preset` on JSR lists them as dependencies. If you added either preset to your app only for this, you can remove it.
