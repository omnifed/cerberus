/**
 * The eight steps of the v2 migration: who does what in each one. The stepper
 * and the checklist on the migration page draw it, and `migration-markdown.ts`
 * writes it out for agents. Text can have Markdown code and links.
 */

/** Who does a step: the codemod, a person or their agent, or both. */
export type Who = 'codemod' | 'both' | 'you'

export const WHO: Record<Who, string> = {
  codemod: 'Codemod does it',
  both: 'Codemod and agent/you',
  you: 'Agent/you',
}

export interface MigrationStep {
  /** The id of the step's heading in the guide. */
  id: string
  title: string
  who: Who
  lede: string
  codemod: string[]
  you: string[]
  code?: { source: string; lang: string; title?: string; diff?: boolean }
}

export const MIGRATION_STEPS: MigrationStep[] = [
  {
    id: '1-upgrade-the-packages',
    title: 'Upgrade the packages',
    who: 'codemod',
    lede: 'Cerberus 2 needs Panda CSS 2, so both move together.',
    codemod: [
      'Upgrades them with npm, pnpm, Yarn or Bun.',
      'Sets your catalog entries and the pnpm settings the install needs.',
    ],
    you: [
      'Nothing, unless the install fails. It shows you the log and tries again.',
      'With Deno, upgrade by hand.',
    ],
    code: {
      source:
        'npm install -D @pandacss/dev@^2\nnpm install @cerberus-design/react@^2',
      lang: 'sh',
    },
  },
  {
    id: '2-update-your-panda-config',
    title: 'Update your Panda config',
    who: 'codemod',
    lede: 'Panda gets its Cerberus styles from the design system instead of a preset.',
    codemod: [
      'Rewrites the config and drops what v2 no longer needs.',
      'Runs `panda codegen --clean`.',
    ],
    you: [
      'Update a `styled-system/*.mjs` path in `tsconfig.json`, if you have one.',
    ],
    code: {
      source:
        "- presets: [createCerberusPreset()],\n+ designSystem: '@cerberus-design/react',",
      lang: 'ts',
      title: 'panda.config.ts',
      diff: true,
    },
  },
  {
    id: '3-update-path-aliases',
    title: 'Update path aliases',
    who: 'both',
    lede: 'Cerberus imports `styled-system/*`, so your app has to know where that is.',
    codemod: [
      'Adds the path to `tsconfig.json`.',
      'Asks you to add it when the file extends another config.',
      'Replaces Turbopack aliases that leave out a folder v2 imports.',
    ],
    you: ['Add the bundler alias. Next.js and Vite need one.'],
    code: {
      source: '"paths": {\n  "styled-system/*": ["./styled-system/*"]\n}',
      lang: 'json',
      title: 'tsconfig.json',
    },
  },
  {
    id: '4-theme-and-styling-changes',
    title: 'Theme and styling changes',
    who: 'both',
    lede: 'Color modes are class names now, and the Panda factory is called `styled`.',
    codemod: [
      'Renames the conditions, font variables and factory in JS, TS, CSS and SCSS.',
    ],
    you: [
      'Fix its TODOs: `data-color-mode` in HTML files, and code that sets the mode from JavaScript.',
    ],
    code: {
      source: '- <html data-color-mode="dark">\n+ <html className="dark">',
      lang: 'tsx',
      title: 'layout.tsx',
      diff: true,
    },
  },
  {
    id: '5-component-namespaces',
    title: 'Component namespaces',
    who: 'both',
    lede: 'Each component is one import with its parts attached.',
    codemod: [
      'Renames parts, prop types and deep imports.',
      'Leaves a TODO where a name clashes with yours.',
    ],
    you: ['Replace the few APIs v2 removed, such as `useAvatarContext`.'],
    code: {
      source:
        "- import { Dialog, DialogTrigger } from '@cerberus-design/react'\n+ import { Dialog } from '@cerberus-design/react'\n\n- <DialogTrigger asChild>\n+ <Dialog.Trigger asChild>",
      lang: 'tsx',
      title: 'booking-dialog.tsx',
      diff: true,
    },
  },
  {
    id: '6-changed-behavior',
    title: 'Changed behavior',
    who: 'both',
    lede: 'Some code compiles in both versions but renders differently. `tsc` can’t find it.',
    codemod: [
      'Finds parts that will crash outside their root.',
      'Keeps v1’s behavior where one edit can, and lists the places to look at.',
    ],
    you: [
      'Look at the places it lists.',
      'Read the notes for [the components you use](#changes-by-component).',
    ],
  },
  {
    id: '7-prop-and-variant-changes',
    title: 'Prop and variant changes',
    who: 'both',
    lede: 'Ten components changed a prop or a variant.',
    codemod: [
      'Rewrites most of them, and moves variants to the root.',
      'Shows you the options when a v1 look has no match in v2.',
    ],
    you: [
      'You choose how those look. The codemod applies each answer everywhere.',
    ],
    code: {
      source: '- <Button shape="default">\n+ <Button shape="squared">',
      lang: 'tsx',
      diff: true,
    },
  },
  {
    id: '8-build-your-app-and-open-it',
    title: 'Build your app and open it',
    who: 'you',
    lede: 'A passing type check doesn’t mean every page renders.',
    codemod: ['Type-checks your app and reminds you to build it.'],
    you: ['Run your build.', 'Open the pages you use most, in light and dark.'],
    code: {
      source: 'npm run build',
      lang: 'sh',
    },
  },
]
