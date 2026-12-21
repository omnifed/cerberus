---
'@cerberus-design/react': minor
'@cerberus/panda-preset': minor
'@cerberus-design/codemod': patch
---

No `Tag` takes the `action` palette any more, as in v1 (#2929). In `2.0.0`, `<Tag palette="action">` compiled with or without `onClick`. Without it, it rendered a filled tag with no palette styles, since the `tag` recipe has no `action`. `action` is gone from the `closableTag` recipe, `ClosableTagProps` and `TagProps`, so it's now a type error: use `secondaryAction`.

Closable tags follow the closable Tag design. They take `secondaryAction` (the default), the new neutral `page`, or `danger`, each `filled` or `outlined`. They are `2rem` tall with a `1px` border. The close button is a ghost `IconButton` that fills the tag's height inside its border: `action`, or `danger` on a `danger` tag. While `pending`, the tag is neutral and shows a skeleton bar (the global `aria-busy` skeleton) in place of its label, with no close button. Every text color passes WCAG AA in each theme, light and dark. The filled `danger` closable tag is now `danger.text.100` on `danger.surface.100`, because `2.0.0`'s `danger.text.inverse` on `danger.bg.initial` failed contrast.

The codemod rewrites a closable `palette="page"` in v1 code to `palette="secondaryAction"`, since v1 rendered it that way. Where it can't tell v1 code from v2, it flags it (`tag-closable-palette`).
