---
'@cerberus-design/data-grid': patch
---

Use the current pagination callbacks after DataGrid props change without recreating the grid store or resetting its state. Preserve reactive count getters in the initial pagination options.
