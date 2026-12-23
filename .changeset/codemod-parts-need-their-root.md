---
'@cerberus-design/codemod': patch
---

Find v2 parts outside their root, such as a `Field.HelperText` next to its `Field`. They type-check and build, then throw when they render, and the codemod used to call that `clean`. It now follows each part through the components and Next.js layouts that render it. One that will crash is work left in the run's summary, `check`, the report (`rootless`) and the last screen, and `finish` by hand has a card for it with a suggested wrap. One it can't follow is listed to look at, and doesn't block.

The last screen, `check` and the next steps also say that your app's build wasn't checked, with the command to run.
