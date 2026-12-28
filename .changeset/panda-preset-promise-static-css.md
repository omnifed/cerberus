---
'@cerberus/panda-preset': patch
---

Fix `createCerberusConfig` so a preset passed as a Promise or by name, or nested in another preset, keeps its `staticCss.css`, `staticCss.themes` and `themes`. Panda merges the config last, so the lists it returned replaced the ones from any preset it couldn't read up front. You no longer need to await a preset before you pass it.
