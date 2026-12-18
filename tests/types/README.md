# Type tests

Compile-only tests for public prop types. `pnpm --filter tests lint:types`
(part of `pnpm lint`) compiles every `*.types.tsx` file here twice: with
`strict: true` and with `strict: false`, because apps that turn off
`strictNullChecks` see different union behavior. Valid usage must compile in
both, and each `@ts-expect-error` must fail in both.
