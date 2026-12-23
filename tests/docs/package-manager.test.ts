import { describe, expect, test } from 'bun:test'
import { commandFor } from '../../docs/lib/package-manager'

const all = (npm: string) => [
  commandFor(npm, 'pnpm'),
  commandFor(npm, 'deno'),
  commandFor(npm, 'bun'),
  commandFor(npm, 'npm'),
]

describe('commandFor', () => {
  test.each([
    [
      'npm install -D @pandacss/dev@^2',
      'pnpm add -D @pandacss/dev@^2',
      'deno add -D npm:@pandacss/dev@^2',
      'bun add -D @pandacss/dev@^2',
    ],
    [
      'npm install @cerberus-design/react a',
      'pnpm add @cerberus-design/react a',
      'deno add npm:@cerberus-design/react npm:a',
      'bun add @cerberus-design/react a',
    ],
    [
      'npx jsr add @cerberus/panda-preset',
      'pnpm add jsr:@cerberus/panda-preset',
      'deno add jsr:@cerberus/panda-preset',
      'bunx jsr add @cerberus/panda-preset',
    ],
    [
      'npx panda codegen --clean',
      'pnpm panda codegen --clean',
      'deno run -A npm:@pandacss/dev codegen --clean',
      'bunx panda codegen --clean',
    ],
    [
      'npx @cerberus-design/codemod@2 v2',
      'pnpm dlx @cerberus-design/codemod@2 v2',
      'deno run -A npm:@cerberus-design/codemod@2 v2',
      'bunx @cerberus-design/codemod@2 v2',
    ],
    ['npm run dev', 'pnpm run dev', 'deno task dev', 'bun run dev'],
  ])('%s', (npm, pnpm, deno, bun) => {
    expect(all(npm)).toEqual([pnpm, deno, bun, npm])
  })

  test('converts each line', () => {
    expect(commandFor('npm install a\nnpm install -D b', 'pnpm')).toBe(
      'pnpm add a\npnpm add -D b',
    )
  })
})
