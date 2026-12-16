---
'@cerberus-design/codemod': minor
---

Add `@cerberus-design/codemod`, which moves a Cerberus v1 (`1.9.x`) app to v2. Run `npx @cerberus-design/codemod@2 v2 ./src --dry-run` to preview. It has four transforms: `v2/imports` (component namespaces, renamed exports and prop types, moved deep imports), `v2/config` (`designSystem` instead of the Cerberus preset), `v2/styling` (theme and color-mode conditions, `data-color-mode`, the `styled` factory, font variables in JS, CSS and SCSS) and `v2/props` (button shape, Tabs, `DialogProvider`, `<Text as>`). Spots that need a person are listed as "Needs a decision".
