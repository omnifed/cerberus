---
'@cerberus-design/react': patch
---

Published typings import `styled-system/*` by its bare name, the same way the JavaScript does. The inferred part types of about 40 components (`Dialog.Root`, `Tabs.Root`, `Collapsible.Root`…) imported `../../../styled-system/*`, the copy that ships inside the package, instead of the app's generated `styled-system`. The build now fails if a declaration file imports anything outside `dist` by a relative path.
