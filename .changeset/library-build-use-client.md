---
'@cerberus-design/react': patch
'@cerberus-design/data-grid': patch
'@cerberus-design/signals': patch
---

Fix the published `dist` so Server Components can import Cerberus
([#2835](https://github.com/omnifed/cerberus/issues/2835)). A built module now
starts with `'use client'` only when its source does. Factories, types, stores
and constants no longer become client modules, and the directive is always the
first statement, so it takes effect. `dist` also uses `react/jsx-runtime`
instead of `react/jsx-dev-runtime`, so production builds no longer get an
undefined `jsxDEV`.
