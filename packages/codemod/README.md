# Cerberus Codemod

[![NPM Version](https://img.shields.io/npm/v/@cerberus-design/codemod)](https://www.npmjs.com/package/@cerberus-design/codemod)
[![Node](https://img.shields.io/node/v/@cerberus-design/codemod)](https://nodejs.org)

Moves a Cerberus v1 (`1.9.x`) app to v2 in one command. It does the
mechanical parts of the
[migration guide](https://cerberus.digitalu.design/docs/get-started/migrating-to-v2)
and marks the parts that need a person with a `TODO(cerberus-v2)` comment.

<img width="1024" alt="The codemod's interactive mode in a terminal: the three-headed Cerberus logo and the CERBERUS wordmark in amber dots rising out of a glowing line, a preflight list (git tree clean, @cerberus-design/react 1.9.0 installed, 525 files scanned, 333 import Cerberus), and a Transforms panel with the edits and files each of v2/imports, v2/config, v2/styling and v2/props would change: 291 changes, and 52 places that need a decision." src="https://raw.githubusercontent.com/omnifed/cerberus/main/docs/public/images/codemod/select.gif" />

📖 [Read the codemod docs](https://cerberus.digitalu.design/docs/get-started/codemod)

## Run it

From your app's root, on a clean git tree:

```sh
npx @cerberus-design/codemod@2 v2
```

It finds your Panda config and source files by itself.

It needs Node 22 or newer. Run `npx @cerberus-design/codemod@2 --help` for
every option.

## What it does

| Transform    | Rewrites                                                                                                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `v2/imports` | Flat parts and `*Parts` objects → `Component.Part`, renamed exports and prop types, moved deep imports                                                                        |
| `v2/config`  | `presets: [createCerberusPreset()]` → `designSystem: '@cerberus-design/react'`                                                                                                |
| `v2/styling` | Theme and color mode conditions, `data-color-mode` → `className`, `cerberus` → `styled`, font variables, `styled-system` `.mjs` paths and incomplete aliases, `d` → `display` |
| `v2/props`   | Button `shape`, Tabs, `DialogProvider`, `<Text as>` → `<cerberus.h1>`, variants that moved to the root, `Carousel.El`                                                         |

`v2` runs all four in order. Pick some with `--transforms imports,styling`,
or run one alone by name (`v2/styling`).

Where a change needs you, it writes a comment above the line, with a link to
the guide section that explains it:

```tsx
// TODO(cerberus-v2): MenuTrigger is Menu.Trigger with asChild in v2: write <Menu.Trigger asChild>. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#menu
```

It's safe to run again: a second run changes nothing and adds no TODO twice.
It writes every changed file or none.

## The interactive mode

In a terminal it runs as an app. You pick the transforms, watch each one run,
and finish on a summary with two ways to do the rest: with Claude Code
(recommended), or by hand.

<img width="1024" alt="The run screen: a progress bar per transform with its change count, file and edit counters, and a Live panel listing each rewrite as it happens, such as ButtonGroup → Button.Group and Text as small → cerberus.small." src="https://raw.githubusercontent.com/omnifed/cerberus/main/docs/public/images/codemod/run.gif" />

<img width="1024" alt="The summary screen: 317 edits in 146 files with a breakdown per transform, then what's left to settle in large numbers (34 TODOs that need an edit or a yes, 1 choice about looks). Below a line of fire, Next steps offers two cards: Finish with Claude Code, marked Recommended, and Finish by hand. The keys start one, show the diff, and open the report or the guide." src="https://raw.githubusercontent.com/omnifed/cerberus/main/docs/public/images/codemod/summary.gif" />

_Recorded on the `docs/examples` of Cerberus 1.9.0._

`--plain`, `CI`, `NO_COLOR` or a pipe give plain text output instead.

## Finish the migration

What's left after a run needs an edit, a type fix or a choice about how
something should look. Pick how to finish on the summary, or run:

```sh
npx @cerberus-design/codemod@<version> finish
```

Either way, the codemod first upgrades the packages (with the catalog entries
and pnpm settings the install needs), runs `panda codegen`, and fixes
everything with one right answer. Then:

- **By hand**, no AI needed: one card at a time, with your code, a suggested
  fix, and your editor a key away. Stop and come back whenever you like.
- **With Claude Code**: it does the edits, and hands back to the codemod when
  you exit it. Other agents get the prompt.

Both paths show you a before and after for each choice about looks, as a
sketch in the terminal or with the real styles in your browser (`p`). Both end
with the same checks: your formatter, codegen, the type errors v1 didn't have,
and a codemod run that should find nothing.

It also finds v2 parts outside their root, such as a `Field.HelperText` next to
its `Field`: they type-check, then throw when they render. The run isn't clean
until they're fixed. It doesn't run your app's build: do that before you ship.

`skill` or `--skill` only adds the agent skill. It goes in `.claude/skills`,
plus `.agents`, `.cursor`, `.gemini` or `.github` when your repository has
that agent's folder (`--agents` picks them).

## In CI or from an agent

Run it without prompts and read the JSON report, not the terminal:

```sh
npx @cerberus-design/codemod@2 v2 --plain --yes --report cerberus-v2-report.json
```

- `status` is `clean`, `flags` (TODOs need a person) or `errors`.
- `flags` lists each TODO with its `file`, `line`, `message`, guide `url` and
  the exact `comment` to delete once the code is fixed.
- `nextSteps` are the commands and snippets to run next, with stable `id`s.
- `unscanned` lists the `.mdx` files that import Cerberus, which it doesn't
  change.
- The exit code is `0` when it ran (flags included), `1` for an error or a
  dirty git tree, and `130` when stopped.

Re-run it after fixing the TODOs: when nothing is left, it reports `clean`.
The [docs](https://cerberus.digitalu.design/docs/get-started/codemod#the-json-report)
describe every field.

## What it leaves to you, or your agent

Upgrading the packages, `panda codegen --clean`, the `styled-system/*` path
alias, the [changed behavior](https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#6-changed-behavior)
`tsc` can't catch, and `.mdx` files. Its summary prints each step, and the
[`finish` command](#finish-the-migration) takes you through them.

## License

ISC
