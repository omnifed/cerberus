---
'@cerberus/panda-preset': patch
---

Fix `createCerberusConfig` so preset themes are merged. The merge used an async `reduce`, so it always returned a Promise and no preset themes reached the config. It now uses a plain loop. String and Promise presets are skipped here, and Panda still resolves those itself.
