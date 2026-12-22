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

From a clean git tree, preview first, then run it for real:

```sh
npx @cerberus-design/codemod@2 v2 ./src --dry-run
npx @cerberus-design/codemod@2 v2 ./src
```

It needs Node 22 or newer. Run `npx @cerberus-design/codemod@2 --help` for
every option.

## What it does

| Transform    | Rewrites                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `v2/imports` | Flat parts and `*Parts` objects → `Component.Part`, renamed exports and prop types, moved deep imports                                |
| `v2/config`  | `presets: [createCerberusPreset()]` → `designSystem: '@cerberus-design/react'`                                                        |
| `v2/styling` | Theme and color mode conditions, `data-color-mode` → `className`, `cerberus` → `styled`, font variables, `styled-system` `.mjs` paths |
| `v2/props`   | Button `shape`, Tabs, `DialogProvider`, `<Text as>` → `<cerberus.h1>`, variants that moved to the root, `Carousel.El`                 |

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
and finish on a summary that hands the rest to your agent and lists what only
you can do (`m` shows the decisions and next steps by hand).

<img width="1024" alt="The run screen: a progress bar per transform with its change count, file and edit counters, and a Live panel listing each rewrite as it happens, such as ButtonGroup → Button.Group and Text as small → cerberus.small." src="https://raw.githubusercontent.com/omnifed/cerberus/main/docs/public/images/codemod/run.gif" />

<img width="1024" alt="The summary screen: 291 edits in 148 files, a breakdown per transform, a Needs a decision panel that groups the 52 TODO(cerberus-v2) comments with their guide sections, a Next steps panel with the formatter, install, codegen, path alias, tsc and changed-behavior steps, and keys to copy the commands, open the report and open the guide." src="https://raw.githubusercontent.com/omnifed/cerberus/main/docs/public/images/codemod/summary.gif" />

_Recorded on the `docs/examples` of Cerberus 1.9.0._

`--plain`, `CI`, `NO_COLOR` or a pipe give plain text output instead.

## Finish with an agent

Press `enter` on the summary, and the codemod hands the rest to your agent. It
upgrades the packages (with the catalog entries and pnpm settings the install
needs), runs `panda codegen`, adds the migration skill and opens Claude Code
with **"Finish the Cerberus v2 migration"**. Without Claude Code, it prints and
copies that prompt for any agent. In plain mode, run the same step:

```sh
npx @cerberus-design/codemod@<version> finish
```

The agent fixes the TODOs and the type errors, checks the changed behavior,
and re-runs the codemod until it reports `clean`. It fixes on its own only
what keeps your v1 render. Then it walks you through each choice that's left,
one at a time, with a before and after sketch in text, and through the visual
checks.

The skill goes in `.claude/skills`, plus `.agents`, `.cursor`, `.gemini` or
`.github` when your repository has that agent's folder (`--agents` picks
them). To only add the skill, press `s`, pass `--skill`, or run
`npx @cerberus-design/codemod@<version> skill`.

## In CI or from an agent

Run it without prompts and read the JSON report, not the terminal:

```sh
npx @cerberus-design/codemod@2 v2 ./src --plain --yes --report cerberus-v2-report.json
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
[agent skill](#finish-with-an-agent) does them.

## License

ISC
