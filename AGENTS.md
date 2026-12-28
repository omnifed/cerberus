# Cerberus

A React 19 design system built on Ark UI and Panda CSS v2, in a pnpm monorepo.
This file is the source of truth for agents and holds what the code doesn't tell
you. [`CONTRIBUTING.md`](./CONTRIBUTING.md) is the longer version for people.

## Commands

Run everything from the repo root, and target a workspace with
`pnpm --filter <name>`.

| Task                                     | Command                                                  |
| ---------------------------------------- | -------------------------------------------------------- |
| Docs site and sandbox                    | `pnpm start:docs`                                        |
| Rebuild packages while working           | `pnpm watch:react`, `pnpm watch:data-grid`               |
| Regenerate every `styled-system`         | `pnpm codegen:panda`                                     |
| Regenerate component APIs and their docs | `pnpm generate:api && pnpm generate:docs`                |
| Regenerate codemod previews              | `pnpm generate:previews` (after recipe or token changes) |
| One test file or folder                  | `pnpm --filter tests exec bun test react/components/tag` |
| Generator tests                          | `pnpm test:codegen`                                      |
| Install the packed packages in a new app | `pnpm test:packed` (slow; for install-level changes)     |

Work is done when these pass, as in CI:

- `pnpm lint:ox`, `pnpm lint`, `pnpm test` and `pnpm generate:check`
- `pnpm --filter docs build` if you changed anything under `docs/`. `pnpm lint`
  doesn't type-check the docs site, so this is where demo type errors show up.

The pre-commit hook formats the code.

## Conventions

- **Generated files:** a file with an `@generated` header, `docs/generated/**` and
  every `styled-system/` come from the generator. Change the config in
  `tools/codegen/configs/` and regenerate. Components without an Ark UI equivalent
  (Tag, Table, Text and others) have a hand-written `primitives.ts` with no header.
- **New components** start from `pnpm gen:component`, which also creates the
  recipe, tests, docs page and demo.
- **Abstractions** are `function` components that start with `'use client'` and run
  their `children` through `extractParts`
  (`packages/react/src/internal/extract-parts.ts`). Spread `parts.<name>` onto each
  inner layer and render the leftover `content` in the default slot.
  `packages/react/src/components/circular-progress/circular-progress.tsx` is the
  one to follow.
- **Tests** live in `tests/`, mirroring the package they cover. Component tests use
  `describeDXContract` from `tests/test-utils/dx-harness.tsx`, which needs each
  abstraction to render `'Content body'`.
- **Styles** use Panda style props and semantic tokens (`page.text.initial`,
  `danger.border.initial`) instead of raw colors and pixel values, so that they
  work in every theme and mode.
- **Package names:** npm packages are `@cerberus-design/*`, and JSR packages are
  `@cerberus/*`. The `@cerberus` scope on npm belongs to someone else, so docs and
  examples import from `@cerberus-design/react`.
- **Changesets:** public API changes and bug fixes need one (`pnpm changeset`). Ask
  for the bump type if it isn't obvious. Dependency bumps don't need one, because
  the release pipeline writes it.
- **Dependencies:** keep React, Panda CSS, Ark UI and Zag on their latest releases,
  with the Panda, Ark UI and Zag versions matching each other.
- **Issues:** when you start on one, assign the person you're working for
  (`gh issue edit <number> --add-assignee @me`), so other contributors know it's
  taken.

## v2 replaces v1

v1 code is still common in old examples and training data. Write the v2 form:

| v1                                             | v2                                                         |
| ---------------------------------------------- | ---------------------------------------------------------- |
| `presets: [createCerberusPreset()]`            | `designSystem: '@cerberus-design/react'` (or `/data-grid`) |
| `import { cerberus } from 'styled-system/jsx'` | `import { styled } from 'styled-system/jsx'`               |
| `<Text as="h1">`                               | `<cerberus.h1>` (`cerberus` from `@cerberus-design/react`) |
| `createCerberusPrimitive`                      | `cerberus(component, recipe)`                              |
| `FieldParts.Input`, `parts.ts` files           | `Field.Input`: every API is one object with its parts      |
| `<DialogProvider>` around `<Dialog>`           | `<Dialog.Root>` around `<Dialog>`                          |
| `DatePickerInput`                              | `DatePicker.InputGroup` (`DatePicker.Input` is raw)        |
| `<Table.Root caption>`                         | `<Table caption>` (`Table.Root` is only the `div`)         |
| Button `shape="default"`                       | Button `shape="squared"`                                   |
| `_cerberusTheme`                               | `_themeCerberus`                                           |
| `_lightMode`, `_darkMode`                      | `_light`, `_dark`                                          |
| `data-color-mode="dark"`                       | `className="dark"` (`dark`, `light`, `system`)             |
| `--font-poppins`, `--font-recursive`           | `--font-body`, `--font-mono`                               |

The full map is the
[migration guide](./docs/content/docs/get-started/migrating-to-v2.mdx). Update it
when you rename or remove a public API.

## Docs

- Show Cerberus APIs first (the Table API, the `cerberus` factory), in demos too.
  Use a raw Panda API where Cerberus has no equivalent.
- Docs ship with the change, not with the release. Mark what isn't released yet:
  `since: '<version>'` in a page's frontmatter, or
  `<FeatureBadge since="<version>" />` in a section's heading.
- Keep heading ids stable, because released codemods link to them.
- A demo that passes parts as children to an abstraction needs `'use client'`.
  Without it, the overrides may not be picked up.

## Gotchas

- **Every docs page returns a 500 with "designSystem isn't installed"** after a
  package rebuild: stop the docs server, delete `docs/.next` and restart.
- **`has no exported member` for a new recipe:** run `pnpm codegen:panda`. The
  `tests` workspace builds its styles from the packaged design system, so it needs
  the whole chain.
- **`staticCss` or `themes` from a preset go missing:** Panda merges the config from
  `createCerberusConfig` last, so its values replace a preset's. Runtime
  `colorPalette` values depend on the design system's `staticCss.css`.
  `tests/panda-preset/config-resolution.test.ts` checks this in the generated CSS.
- **Large API pages can hang a browser** in docs dev. Check their server-rendered
  HTML with `curl`.
- **Pull requests opened with `GITHUB_TOKEN` don't run CI.** A workflow that opens
  them needs the Cerberus bot app token, as in `.github/workflows/release.yml`.

## Playbooks

Read the one for your task before you start:

- [Create a React component](./.agents/create-react-component.md)
- [Write a recipe](./.agents/create-preset-recipe.md)
- [Write a component docs page](./.agents/create-doc-component-page.md), and
  [how the docs site works](./.agents/docs.md)
- [Change the codemod](./.agents/codemod.md). What it does to each component is
  recorded from real runs in [codemod behavior](./.agents/codemod-behavior.md).
- [Code style](./.agents/style-guide.md)
- [PR autopilot policy](./.github/pr-autopilot.md): Claude reviews open pull
  requests and merges dependency, security, lint and bug-fix ones. The hard limits
  are in `scripts/src/pr-autopilot/config.mjs`.

Skills for Panda CSS, theming, forms, the realtime Data Grid and Cerberus tokens
are in [`.agents/skills/`](./.agents/skills).
