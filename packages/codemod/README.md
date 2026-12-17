# Cerberus Codemod

[![NPM Version](https://img.shields.io/npm/v/@cerberus-design/codemod)](https://www.npmjs.com/package/@cerberus-design/codemod)

Moves a Cerberus v1 (`1.9.x`) app to v2. It does the mechanical parts of the
[migration guide](https://cerberus.digitalu.design/docs/get-started/migrating-to-v2)
and flags the parts that need a person with a `TODO(cerberus-v2)` comment.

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
In a terminal it runs as an interactive app. `--plain`, CI or a pipe give
plain text, and `--report <file>` writes a JSON report for CI and agents.

## What it leaves to you

Upgrading the packages, `panda codegen --clean`, the `styled-system/*` path
alias, the [changed behavior](https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#6-changed-behavior)
`tsc` can't catch, and `.mdx` files, which it lists but doesn't change. Its
summary prints each step.

## License

ISC
