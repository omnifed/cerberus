---
'@cerberus-design/data-grid': patch
---

Fix `DataGrid` ignoring `pagination.pageSize` when `customRange` is also set. The grid now starts on `pageSize`, then falls back to the first value in `customRange`, then `25`. For example, `pageSize: 50` with `customRange: [10, 25, 50, 100]` starts at 50 instead of 10.
