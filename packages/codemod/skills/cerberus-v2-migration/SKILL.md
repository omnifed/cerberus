---
name: cerberus-v2-migration
description: >-
  Finish a Cerberus v1 → v2 migration after the codemod (@cerberus-design/codemod) has run. Use when the user asks to
  finish, complete or continue the Cerberus v2 migration or upgrade, to work through the TODO(cerberus-v2) comments, or
  to act on a cerberus-v2-report.json. Fixes the TODOs and type errors the codemod couldn't, and leaves the choices
  about looks to the person, who makes them on the codemod's own screen.
metadata:
  codemod-version: '{{CODEMOD_VERSION}}'
---

# Finish the Cerberus v2 migration

The codemod does everything with one right answer, and asks the person about looks on its own screen after you. Your
part is the code in between. Work in the app folder, and use the codemod's command wherever this says `codemod`:

```sh
{{CODEMOD}}
```

## 1. See what's left

Run `codemod check`. It lists every TODO that is yours (with a suggested diff when it has one), the type errors v1
didn't have (with a hint), parts that will crash, and MDX files to migrate. That list is your whole job: don't search
the app for more, don't run `tsc` or the codemod yourself, and don't read the report.

- No `cerberus-v2-state.json` in the app folder: the app isn't prepared. Run `codemod finish` first. It upgrades the
  packages, runs codegen and applies the automatic fixes. No `cerberus-v2-report.json` either: the codemod hasn't run.
  Run `codemod v2 . --plain --yes --report cerberus-v2-report.json` before it, on a clean git tree.
- The prompt says the install or codegen failed: read the log it names, fix the cause, and run `codemod finish` again.
  A registry login, network access or a security policy is the person's to solve: stop and ask, with the exact error.

## 2. Fix it

**Keep what v1 rendered.** Read each spot's code, then edit. Batch your reads and edits: many files per turn.

- A suggested diff is usually right. Check it against the code around it, then write it.
- [references/rules.md](references/rules.md) says what a TODO's message doesn't. Read only the rules in your list.
- [references/v2-facts.md](references/v2-facts.md) has the v2 names, props and types. Read it once before you fix type
  errors. Don't look through `node_modules` for an API it covers.
- "Will crash": the part has no root around it, and throws. If its root is next to it, move the part in. If not, wrap
  the part, or the parts that belong together, in `<Field.Root>` (or that component's `.Root`). Don't swap it for a
  plain element: that loses its styles. A "Look at these" part only needs an edit if no parent has its root.
- Delete a TODO's whole comment line when its code is fixed. Leave one you can't settle, word for word.
- Never edit `styled-system/`, and never add `any`, `@ts-ignore` or a lint disable to get past an error.

## 3. Hand over the choices

When a fix would change what people see or do and v1's look can't be kept, it's a choice. **Don't ask in the chat and
don't draw it.** Add it to the codemod's list, leave its TODO in the code, and go on. Never ask about something that
can stay as v1 had it: keep v1 there. Choices `check` lists already are handled: skip them.

Write a JSON file and run `codemod choices add <file>` (or `-` for stdin). One choice per question, with all its spots:

```json
{
  "id": "variant-conflict-dialog-size",
  "title": "Dialogs with two sizes",
  "why": "v1 let the root and the content each have a size. v2 has one size for the whole dialog.",
  "sites": [{ "file": "src/a.tsx", "line": 12 }],
  "preview": { "before": "<Dialog.Root size=\"lg\">\n  <Dialog size=\"sm\">" },
  "options": [
    {
      "id": "small",
      "label": "Small",
      "detail": "Matches the content people see today.",
      "recommended": true,
      "apply": "codemod",
      "edits": [
        {
          "file": "src/a.tsx",
          "find": "exact text, once in the file",
          "replace": "new text"
        }
      ],
      "after": "<Dialog.Root size=\"sm\">\n  <Dialog>"
    },
    {
      "id": "large",
      "label": "Large",
      "detail": "As the root asks for.",
      "apply": "agent",
      "note": "Drop size from Dialog and keep the root's.",
      "after": "<Dialog.Root size=\"lg\">\n  <Dialog>"
    }
  ]
}
```

- Two to four options, exactly one recommended. Plain words: say what people will see, not prop names alone.
- `edits` must include deleting the TODO comment. For a change too big for exact edits, use `"apply": "agent"` with a
  `"note"` that says how.
- For a field label, `"preview": { "scene": "field-label" }` with options that have `"look": "above"` or `"kept"`; for
  an admonition heading, `"scene": "admonition-heading"` with the same looks. Then no `before` and `after`. Put the
  real text in the site: `"values": { "label": "Email" }`, or `{ "heading": "…", "text": "…" }`.
- The command says what's wrong with a choice. Fix it and add it again.

## 4. Finish

Run `codemod check` until only choices are left, then stop. Tests that look for v1 markup (`data-color-mode`) in files
you changed: update them. The codemod formats, type-checks and re-runs itself after you, so don't.

End with a message of at most eight lines: what you fixed (counts), anything still open with `file:line`, then "Not
checked: your app's build" with the command `check` gives. Don't run the build, and don't say the app works. The last
line:

> Exit Claude Code (`/exit`) and the codemod goes on: your choices with previews, then the final checks.

If the codemod didn't start you, end with this instead: run `codemod choices` in a terminal. Don't commit.
