/**
 * What to do after the codemod: the parts of the migration guide it leaves to
 * a person. The plain summary prints them and the report lists them.
 */
import { guide } from './guide'
import type { Edit } from './types'

export interface NextStep {
  /** Stable, for tools that read the report: `install`, `aliases`… */
  id: string
  title: string
  /** A command to run, when there is one. */
  command?: string
  /** A snippet to add, when there is one. */
  snippet?: string
  url: string
}

export const INSTALL_COMMAND =
  'npm install @cerberus-design/react@^2 && npm install -D @pandacss/dev@^2'

export const ALIAS_SNIPPET =
  '"paths": { "styled-system/*": ["./styled-system/*"] }'

/** How many paths into `styled-system` the run moved from `.mjs` to `.js`. */
export function rewrittenPaths(edits: readonly Edit[]): number {
  return edits.filter(
    (edit) => edit.transform === 'v2/styling' && /\.mjs$/.test(edit.from),
  ).length
}

export function nextSteps(options: {
  dryRun: boolean
  /** How many MDX files import Cerberus (the codemod doesn't read MDX). */
  unscanned?: number
  /**
   * How many `styled-system` paths the run moved to `.js` (`rewrittenPaths`).
   * They resolve only once codegen has written the `.js` files.
   */
  paths?: number
}): NextStep[] {
  const mdx = options.unscanned ?? 0
  const paths = options.paths ?? 0
  return [
    options.dryRun
      ? {
          id: 'write',
          title: 'Run again without --dry-run to write the changes.',
          url: guide('checklist'),
        }
      : {
          id: 'format',
          title:
            'Run your formatter: the codemod keeps your formatting but does not format.',
          url: guide('checklist'),
        },
    {
      id: 'install',
      title: 'Upgrade the packages (Panda CSS v2 needs Node 22 or newer).',
      command: INSTALL_COMMAND,
      url: guide('1-upgrade-the-packages'),
    },
    {
      id: 'codegen',
      title: paths
        ? `Regenerate styled-system before you start the app: the ${paths === 1 ? 'path' : `${paths} paths`} the codemod moved to styled-system .js files resolve only after this.`
        : 'Regenerate styled-system.',
      command: 'npx panda codegen --clean',
      url: guide('2-update-your-panda-config'),
    },
    {
      id: 'aliases',
      title:
        'Point styled-system/* at your styled-system folder in tsconfig.json compilerOptions.',
      snippet: ALIAS_SNIPPET,
      url: guide('3-update-path-aliases'),
    },
    {
      id: 'decisions',
      title:
        'Run tsc, then work through the TODO(cerberus-v2) comments ("Needs a decision").',
      command: 'npx tsc --noEmit',
      url: guide('5-component-namespaces'),
    },
    ...(mdx
      ? [
          {
            id: 'mdx',
            title: `Migrate ${mdx === 1 ? 'the MDX file that imports' : `the ${mdx} MDX files that import`} Cerberus by hand: the codemod doesn't read MDX.`,
            url: guide('checklist'),
          },
        ]
      : []),
    {
      id: 'changed-behavior',
      title:
        'Check §6 Changed behavior: tsc cannot find these, so search your code for each one.',
      url: guide('6-changed-behavior'),
    },
  ]
}
