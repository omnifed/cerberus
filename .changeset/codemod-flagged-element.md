---
'@cerberus-design/codemod': patch
---

Fixes and choices change only the element a TODO is about. When JSX was nested on one line, `finish` could change an element around it instead: drop a parent's `shape`, or suggest removing the code next to a `ProgressBar`. When two elements on a line share a TODO, it leaves both for you.
