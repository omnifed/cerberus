---
'@cerberus-design/codemod': patch
---

Finish the v2 migration with Claude Code (recommended) or by hand. After a run, pick one on the summary (or run `npx @cerberus-design/codemod@<version> finish`). Either way, the codemod notes the type errors v1 already had, upgrades the packages with the catalog entries and pnpm settings the install needs, runs `panda codegen`, adds the `styled-system/*` path, and fixes every TODO with one right answer.

By hand, it then takes you through the rest one card at a time: your code, a suggested diff and your editor for each TODO, then the new type errors and the changed behavior. You can undo, skip, stop and come back. With Claude Code, it opens Claude with only what's left, and goes on when you exit it. Other agents get the prompt.

Both paths show each choice about looks with a before and after, as a sketch in the terminal or with the real v1 and v2 styles in the browser, and apply your answer everywhere. Both end with the same checks: your formatter, codegen, types, and a codemod re-run.

New commands: `finish`, `check` (what's left, as text), `choices`, and `skill` (also `--skill`) to only add the agent skill. The report has a new `agent` next step, and `done` on the steps `finish` did.

A gradient `Tag` with `usage="filled"` is now a choice that keeps the filled gradient by default, since v2 fills gradient tags without the prop. A `usage` from a variable or a spread is no longer flagged.

The install step now asks for at least the codemod's own version (`^2.1.0`) instead of `^2`, so an old lockfile can't keep a release without its fixes.
