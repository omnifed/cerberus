# Migration skill eval fixtures

Synthetic files the eval (`../index.ts`) adds to the v1.9.0 `docs/examples`
app, for patterns the examples don't have: the rules the admin app hit in the
codemod smoke tests (#2937), a file whose Cerberus version is unknown, and a
v2 file nothing may change. No app source: each is written from the rule.

- `v1/`: v1 code under the app's `package.json` (Cerberus 1.9.0).
- `unknown/`: a package with no Cerberus dependency, so the codemod can't tell
  which version its code is for (`v1-object-unknown`). Git history says v1:
  it was there before the codemod ran, in a v1 app.
- `v2/`: a package on Cerberus 2. The codemod and the skill leave it as is.
- `roots/`: a Next.js app for guide §6, "Parts need their root". In
  `app/signup`, one part is next to its root and one is in the wrong root: both
  crash in v2. `app/profile` and `src/` must stay as the codemod wrote them:
  one part's root is in another file, and nothing here renders `legend.tsx`.
