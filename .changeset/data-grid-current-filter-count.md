---
'@cerberus-design/data-grid': patch
---

Fix `DataGrid` so `pagination.onFilterChange` uses the handler from the latest render, and a plain-number `pagination.count` passed on a later render updates the row and page counts. A `count` of `0` now keeps the grid in server-side mode, so filter and sort changes still reach your server when a query has no matches.
