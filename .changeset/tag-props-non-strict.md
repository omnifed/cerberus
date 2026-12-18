---
'@cerberus-design/react': patch
---

Fix `<Tag>` types that rejected valid props in apps without
`strictNullChecks`. `<Tag palette="page">`, a variable or conditional
palette (including one typed `TagProps['palette']`), and a `TagRootProps`
value spread into `<Tag>` now compile with `strict: false` as well as
`strict: true`.

`<Tag>` now has an overload per kind of tag instead of one `TagProps` union:
closable when `onClick` is set, gradient when `gradient` is set, and filled
otherwise. `TagProps` still works for a value of any kind. As in v1,
`TagRootProps` (and `TagGradientProps`) have no `onClick`, because `onClick`
makes `<Tag>` a closable tag.
