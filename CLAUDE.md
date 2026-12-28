@AGENTS.md

<!-- claude-reflect: learned rules (saved from the band; edit freely) -->

## Learned rules

- When you start work on a GitHub issue, assign the user to it (`gh issue edit <number> --add-assignee @me`) so other contributors know it is taken.

- Whenever you run `pnpm generate:api`, also run `pnpm generate:docs` and push its output with the same change.

- Use @cerberus-design/react as the npm package name in docs and code; the @cerberus npm scope is taken, while the JSR scope is cerberus.

- In docs, promote Cerberus APIs (Table API, cerberus factory) over raw Panda APIs wherever possible, including in demos.

- Keep Panda CSS, Ark UI, Zag, and React on their latest releases, and keep the Panda, Ark UI, and Zag package versions matching each other, so they stay compatible.

<!-- end claude-reflect -->
