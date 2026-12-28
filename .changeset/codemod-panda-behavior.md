---
'@cerberus-design/codemod': patch
---

Catch three Panda v2 changes that break v1 code without an error.

- **`d` style prop:** `d="flex"` becomes `display="flex"`, in style props and in `css()`, `cva()` and patterns. In Panda, `d` is the SVG path property, and it only worked as `display` in v1 when another file used the same value. An SVG `path` keeps its `d`, and unclear cases get a TODO (`d-style-prop`).
- **`cssgen:done` hooks:** one that returns CSS gets a TODO (`cssgen-done-return`), because Panda v2 ignores what it returns.
- **`styled-system` aliases:** Turbopack aliases that leave out a folder Cerberus v2 imports become one `'styled-system/*'` alias. In a webpack or Vite config they get a TODO (`styled-system-alias`). `finish` now points at a bundler alias that can't work, not only at a missing one.
