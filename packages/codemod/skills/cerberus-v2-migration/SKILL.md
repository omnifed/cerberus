---
name: cerberus-v2-migration
description: >-
  Finish a Cerberus v1 → v2 migration after the codemod (@cerberus-design/codemod) has run. Use when the user asks to
  finish, complete or continue the Cerberus v2 migration or upgrade, to work through the TODO(cerberus-v2) comments, or
  to act on a cerberus-v2-report.json. Applies the codemod's next steps, fixes each flagged TODO, fixes the type errors
  v2's stricter types find, checks the changed behavior the compiler can't, and ends with a type-checking app and a
  clean codemod re-run.
metadata:
  codemod-version: '{{CODEMOD_VERSION}}'
---

# Finish the Cerberus v2 migration

The codemod did the mechanical part and wrote a JSON report. Your job is everything after it. When you're done:

- the app type-checks and builds against Cerberus v2,
- a codemod re-run reports `status: "clean"` with 0 edits, and
- you've walked the person through what only a person can do, one item at a time.

People run this on large apps. **Do as much as you safely can on your own first, then ask.** Collect the Asks while
you work and keep going; the person answers them all in one walk-through near the end
([walkthrough.md](references/walkthrough.md)), not one interruption at a time.

## The one rule: keep what v1 rendered

Fix something on your own only when there is one v2 form that renders and behaves the way the v1 code did. When a
fix would change what renders (layout, styles, copy, focus, what's announced) or needs a design choice, **ask**, with
the options and the v1 behavior. When code is right but looks different in v2, **list it** as a visual check.

Each rule in [references/rules.md](references/rules.md) is labeled **Fix**, **Fix + check**, **Ask** or **Report**.
Labels are defaults: a Fix that turns out to change what renders becomes an Ask.

## Sources of truth

- The report: `cerberus-v2-report.json` (or the file passed to `--report`). Contract: `reportVersion: 1`.
- The migration guide: the `guide` URL in the report. Every flag and next step has a `url` to its section. Read
  the section before fixing a kind of flag for the first time.
- These references: [rules.md](references/rules.md) (every flag rule),
  [changed-behavior.md](references/changed-behavior.md) (what to search for),
  [type-errors.md](references/type-errors.md) (tsc errors that aren't flags),
  [walkthrough.md](references/walkthrough.md) (how to walk the person through what's left, with sketches).

Never guess a v2 API. Check the installed package's types (`node_modules/@cerberus-design/react`) or the guide.

## Step 0: find the report

1. Look for `cerberus-v2-report.json` in the app folder (where `package.json` is), or the file the user names.
2. No report: run the codemod from the app folder, with the version this skill came with (`metadata.codemod-version`
   above) or the version the user asks for:

   ```sh
   npx @cerberus-design/codemod@<version> v2 . --plain --yes --report cerberus-v2-report.json
   ```

   Use path `.`, not `./src`: the codemod also migrates `panda.config.ts` and config files at the root.

3. Check the report:
   - `reportVersion` is `1`. Otherwise stop and tell the person this skill doesn't match their codemod.
   - `paths` should cover the app's Panda config (`panda.config.*`). If it doesn't (a run on `./src`), dry-run the
     codemod on the config too (`v2 panda.config.ts --dry-run`), and apply it (without `--dry-run`) if it edits
     anything: codegen needs a v2 config.
   - `dryRun: true` or `written: false`: nothing was written. Run the codemod again without `--dry-run`.
   - `status: "errors"`: read `errors[]`. A `write` error is a file the codemod couldn't write (permissions, a
     lock): fix the cause and re-run. A parse error is a file a transform couldn't read: fix the syntax if it's broken,
     otherwise migrate that file by hand with the same rules, and tell the person.
4. **Started by the codemod?** `cerberus-codemod finish` (enter on its summary) opens you with a prompt that says
   which steps it already did, and marks them `"done": true` in `report.nextSteps`. Trust that and skip them. If
   it says the install failed, read the log it names and fix that first.
5. **Checkpoint.** The codemod refuses to run on uncommitted changes, and so will your verify step. If the codemod's
   changes aren't committed, ask once: "Commit the codemod's changes as a checkpoint before I continue?" Commit only
   if the person says yes. Don't push.

## Step 1: the next steps

Work through `report.nextSteps` in order, skipping any with `"done": true`. Ids are stable; titles are for people.

| id                 | What you do                                                                                                                                                                                                                                                                                              |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `write`            | Dry run: run the codemod again without `--dry-run`, then restart at Step 0.                                                                                                                                                                                                                              |
| `format`           | Run the project's own formatter on the changed files (its `format` script, Prettier, Biome, oxfmt…) at the end, before the verify step. Never introduce a formatter.                                                                                                                                     |
| `install`          | Apply `snippet` exactly as printed, then run `command`. See below.                                                                                                                                                                                                                                       |
| `codegen`          | Run `command` (`npx panda codegen --clean`) after the install.                                                                                                                                                                                                                                           |
| `aliases`          | Add `snippet` to `compilerOptions` in the tsconfig.json that covers the app, merged into any `paths` already there (and `baseUrl` if the existing paths need it). If the bundler doesn't read tsconfig paths (Vite without a plugin, webpack, Jest, Vitest), add the matching alias there too: guide §3. |
| `decisions`        | Step 2 and Step 3.                                                                                                                                                                                                                                                                                       |
| `mdx`              | Step 5.                                                                                                                                                                                                                                                                                                  |
| `changed-behavior` | Step 4.                                                                                                                                                                                                                                                                                                  |
| `agent`            | That's you. Skip it.                                                                                                                                                                                                                                                                                     |

An unknown id: read its `title` and `url`, and do what it says if it's safe, or ask.

### Install

- The `snippet` goes in the file the title names (`pnpm-workspace.yaml` at the workspace root, or the catalog file).
  Merge into existing keys: never replace an existing `catalog`, `allowBuilds` or `minimumReleaseAgeExclude`
  list, and keep its other entries. Then run the `command` as printed, from the folder the title names.
- Keep specs as printed: exact canary versions, `npm:@jsr/cerberus__…` names, `npm:` aliases.
- If the install fails, read the error. Network or registry access, an auth prompt, or a policy the user's org set
  (a release-age gate, an approval for build scripts) is the person's to resolve. It's a blocker: walk them through
  it right away (walkthrough.md, "Blockers first"), with the exact command and the error. Don't loosen security
  settings on your own.
- Panda v2 and its `@parcel/watcher` need Node 22 or newer. Check `node --version` before installing.

## Step 2: the TODOs

Each flag in `report.flags[]` has `rule`, `file`, `line` (the flagged code, under its comment), `message`, `url`
and `comment` (the comment's exact text).

1. Group flags by `rule`. Do all of one rule, then the next: Fix rules first, then Fix + check, then collect the Asks.
2. For each flag, find the comment by its exact `comment` text (line numbers move as you edit). In JSX it is wrapped
   in `{/* … */}`. In CSS, `/* … */`. In HTML, `<!-- … -->`.
3. Fix the code below the comment as [rules.md](references/rules.md) says for that rule, then **delete the whole
   comment** (with its `{/* */}` wrapper and its line). A TODO you can't resolve stays, word for word: the re-run
   must still find it.
4. A rule not in rules.md (from a newer codemod): follow its `message` and `url`, and treat it as an Ask if the
   message doesn't give a single fix.

Don't stop for an Ask: note the rule, its sites, the v1 behavior, the options and your recommendation, and go on.
You ask them all in Step 6, one card per rule.

## Step 3: type-check

Run the project's type-check (its `typecheck` or `lint:ts` script, else `npx tsc --noEmit` with the app's
tsconfig). Fix every error in app code:

- An error on a line a TODO flagged: the flag's fix covers it.
- Anything else from Cerberus or `styled-system`: [type-errors.md](references/type-errors.md). Many are props that
  **v1 typed loosely and never used**: check what v1 did with the prop before you change it, and keep that.
- Errors that aren't from the migration (they were there on v1): leave them, and list them. Check against the v1
  checkpoint (`git stash` isn't needed: `git show <checkpoint>^:file` or run tsc on the pre-codemod commit in a
  worktree) when you aren't sure.

Repeat until the only errors left are the pre-existing ones.

## Step 4: changed behavior (guide §6)

The compiler can't see these: the names exist in v1 and v2 and mean different things. Search the app for each item
in [changed-behavior.md](references/changed-behavior.md) and handle it by its label. Limit the search to files that
import Cerberus (`@cerberus-design/react`, `@cerberus/react` or the app's alias for it).

## Step 5: MDX

`report.unscanned[]` lists MDX files that import Cerberus. The codemod doesn't read MDX, so migrate the JS and JSX in
them by hand with the codemod's rules: the renames in guide §5 (flat parts and `*Parts.X` → `Component.Part`,
merged into one namespace import), `shape="default"` → `"squared"`, `Tabs.Tab`/`Tabs.Panel` →
`Tabs.Trigger`/`Tabs.Content`, `DialogProvider` → `Dialog.Root`, `<Text as="h1">` → `<cerberus.h1>`, and the
flag rules. Nothing re-checks MDX, so list each file as a visual check.

## Step 6: walk the person through the choices

Everything with one right answer is done. Now walk the person through every Ask you collected (and any blocker you
couldn't clear), one card at a time, as [walkthrough.md](references/walkthrough.md) says: plain words, a
before/after sketch labeled `Sketch: not the real UI. Check it in the app.`, the options with your recommendation
first, and a Skip option. Apply each answer before the next card.

## Step 7: verify

1. Run the formatter (`format` step).
2. `npx panda codegen --clean`, then the type-check. Only the pre-existing errors are left.
3. The app's build (`build` script), if it has one and can run without secrets or services. If it needs them, say so.
4. The app's tests, if they run locally. A test that selects on `data-color-mode`, `data-orientation` or "(required)"
   text may need the v2 value (changed-behavior.md).
5. Re-run the codemod as a dry run, so it doesn't need a clean tree, with the version in `report.codemod.version`
   and the paths in `report.paths` (from the same folder as the first run):

   ```sh
   npx @cerberus-design/codemod@<version> v2 <paths> --plain --yes --dry-run --report cerberus-v2-rerun.json
   ```

   Use a report file of its own, so the original report stays as it was, and delete it when you're done.

   It must report `status: "clean"` and `summary.edits: 0`. A flag left over is a TODO you didn't fix: fix it, or
   it's one of the Asks still waiting on the person. Any edit means some v1 code is left: let it migrate, then check
   the result like the rest.

6. Delete the report file if it's untracked and the person doesn't want it.

## Step 8: visual checks, then hand off

Walk the person through the visual checks (walkthrough.md, "Visual checks"), one page or component at a time, and
fix what they say looks wrong. Then finish with a short summary, in this order:

1. **Done:** the next steps applied, counts of TODOs fixed per rule, type errors fixed, §6 items fixed, MDX files.
2. **What they chose:** one line per Ask, and what you changed for it.
3. **Still open:** anything skipped (each with `file:line`; its TODO is still in the code), checks left for later,
   steps you couldn't run, and pre-existing type errors.
4. The re-run result (`status`, flags, edits) and the type-check result.

Keep it short: counts, not a diff. Don't commit unless the person asks.

## Don't

- Don't hand-edit generated files (`styled-system/`): run codegen.
- Don't add `// @ts-ignore`, `any` casts or `eslint-disable` to get past a migration error.
- Don't remove a TODO you haven't resolved, or edit its text.
- Don't upgrade unrelated packages, or change versions the install step printed.
- Don't change the codemod's own edits back unless they are wrong: if one is, keep the v1 behavior, and tell the
  person, so it can be reported to Cerberus (https://github.com/omnifed/cerberus/issues).
