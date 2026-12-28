# Work on the Codemod

Use this playbook to change, test or write about `@cerberus-design/codemod`, the
command that moves a Cerberus v1 (`1.9.x`) app to v2. Follow the rules in the
root [`AGENTS.md`](../AGENTS.md).

**Don't describe its behavior from memory or from the rule names.** Rules only
list the exceptions. Look the component up in
[`codemod-behavior.md`](./codemod-behavior.md), which is recorded from real
runs, or run it yourself (below). Ordinary v1 code is rewritten with no TODO.

## How it works

1. **Transforms** run in order on every file: `v2/imports`, `v2/config`,
   `v2/styling`, `v2/props`. All changed files are written, or none.
2. Where only a person can decide, it writes a
   `TODO(cerberus-v2): … <guide link> [rule-id]` comment above the line.
3. **Finishing** starts from the last screen, or later with `finish`: Claude
   Code or by hand. Either way it upgrades the packages, applies the fixes with
   one right answer, and ends with the same checks.

It never runs the app's build, and says so.

## Where things are

| Path                                             | What                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------- |
| `packages/codemod/src/transforms/v2/`            | The rewrites. `rename-table.ts` maps every v1 export                              |
| `packages/codemod/src/rules.ts`                  | Every TODO rule, and who settles it: `fix`, `check` or `ask`                      |
| `packages/codemod/src/guide.ts`                  | Links to the migration guide's sections                                           |
| `packages/codemod/src/guided/`                   | Finishing: suggested fixes, choices, previews, checks                             |
| `packages/codemod/src/guided/root-parts.ts`      | Which v2 parts throw outside their root                                           |
| `packages/codemod/src/tui/`                      | The interactive screens                                                           |
| `packages/codemod/skills/cerberus-v2-migration/` | The skill it gives the app's agent. It ships in the package                       |
| `tests/codemod/`                                 | Fixtures and tests, by area                                                       |
| `docs/content/docs/get-started/`                 | The pages people read: `codemod.mdx`, `migrating-to-v2.mdx`                       |
| `docs/data/migration/`                           | What those pages draw. `rules.json` and `tour.json` are recorded from the codemod |
| `docs/utils/migration-markdown.ts`               | Writes the pages' widgets as Markdown for agents                                  |

## Rewrite or TODO?

- One v2 form renders the same as v1: rewrite it.
- v1 ignored it (children of `ProgressBar`): remove it, unless a spread hides
  what's there.
- Someone only left out an optional prop: do nothing.
- Every fix changes how it looks, or the code can't be read for certain: leave a
  TODO. Never guess.

## Change a rewrite

1. Add or edit a fixture in the matching `tests/codemod/` folder:
   `<case>.input.tsx`, and optionally `<case>.dependencies.json` or
   `<case>.panda-config.ts`.
2. Change the transform.
3. If it's a case someone would look up, add it to
   `tests/codemod/behavior/samples.ts`.
4. Record, then **read the whole diff**, because recording accepts any output:

   ```bash
   CODEMOD_RECORD=1 pnpm --filter tests exec bun test codemod
   ```

5. If the guide, the README or the skill describes it, update them.
6. Add a changeset for `@cerberus-design/codemod`.

## Add a TODO rule

An id is a contract: it's in people's code and in the JSON report. **Never
rename or reuse one.** The rest is enforced by tests:

- Add it to `packages/codemod/src/rules.ts` with a fixture that shows it.
- Label it the same way in
  `packages/codemod/skills/cerberus-v2-migration/references/rules.md`.
- Link it to a heading that exists in `migrating-to-v2.mdx`.

**Keep that page's headings.** Released versions link to them from TODO
comments, and a renamed heading breaks those links for good.

## Run it

From a v1 app's folder. Without `--dry-run` it writes the changes, and needs a
clean git tree:

```bash
bun <repo>/packages/codemod/src/bin.ts v2 --dry-run --plain
```

In docs, show one command, `npx @cerberus-design/codemod@2 v2`, run from the
app's root. With no path it scans the whole app and finds the Panda config. The
last screen leads into finishing, so `finish` is only for coming back later.

## Test it

| What                          | Command                                                      |
| ----------------------------- | ------------------------------------------------------------ |
| Everything but the eval       | `pnpm --filter tests exec bun test codemod`                  |
| Update recorded files         | `CODEMOD_RECORD=1 pnpm --filter tests exec bun test codemod` |
| Before/after preview styles   | `pnpm generate:previews` (after a recipe or token change)    |
| An agent finishes a migration | `pnpm --filter tests run eval:migration-skill run`           |

- The end-to-end test runs the CLI on v1.9.0's own examples and type-checks the
  result. It needs the `v1.9.0` git tag, and is skipped without it.
- CI needs every line of `packages/codemod/src` covered.
- **The eval runs a real agent and costs a few dollars.** Ask the user first.
  Run it after changing the skill, or what the codemod hands over.

## Change the pages

- After you change a rule, a message or a rewrite, record the pages' data:
  `CODEMOD_RECORD=1 pnpm --filter tests exec bun test codemod/docs/data`.
- Never remove a section's id. Released codemods write links to them into
  people's code. `tests/codemod/docs/links.test.ts` fails when one breaks.
- Docs don't wait for a release. Mark a section that needs an unreleased
  version with `<FeatureBadge since="2.1.0" />` in its heading, or `since` on a
  `<ComponentChange>`. Neither changes its id.
- A new widget needs a Markdown version in `docs/utils/migration-markdown.ts`.
  An agent reads only that.
