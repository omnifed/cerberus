---
'@cerberus/panda-preset': patch
'@cerberus-design/react': patch
---

Fix missing CSS for style props passed to the `cerberus` factory. Panda only
extracts style props from its own `styled` factory, so
`<cerberus.h2 textStyle="heading-md">` rendered a class with no CSS behind it.
`createCerberusConfig` now adds `cerberusFactoryPlugin`, which lets Panda read
`cerberus` from `@cerberus-design/react` as `styled`. If you build your config
with Panda's `defineConfig`, add `cerberusFactoryPlugin()` to `plugins`.
