/**
 * `v2/imports`: flat parts and `*Parts.X` become `Component.Part`, renamed
 * names and prop types follow the rename table, deep button imports move to
 * `/buttons`, and the parts of a component merge into one namespace import.
 * First, while the v1 names are known, it rewrites v1 props and children
 * that v2 reads another way (`v1-props.ts`) and flags part children
 * (`part-children.ts`).
 */
import { rewriteCerberusImports } from '../cerberus-imports'
import { jsTransform } from '../js'
import { flagPartChildren } from './part-children'
import {
  DEEP_PATH_MOVES,
  DEEP_PATH_RENAMES,
  MEMBER_RENAMES,
  RENAME_TABLE,
} from './rename-table'
import { rewriteV1Objects } from './v1-objects'
import { rewriteV1Props } from './v1-props'

export const imports = jsTransform(
  {
    name: 'v2/imports',
    title: 'Imports',
    summary: 'Namespaces, renamed parts, deep import paths',
    sections: [
      '5-component-namespaces',
      'types',
      'menu',
      'tabs',
      'table',
      'clipboard',
      'carousel',
      'pagination',
      'field',
      'children-are-part-overrides',
    ],
    description:
      'Flat parts and *Parts objects → Component.Part, renamed exports and prop types, moved deep imports, MenuTrigger → Menu.Trigger asChild, v1 object members that changed, v1 props and children that v2 reads another way',
  },
  ({ j, root, context }) => {
    // Before the part-children check, which reads a rewritten Tooltip
    // trigger as v1's
    const props = rewriteV1Props(j, root, context)
    const children = flagPartChildren(j, root, context)
    // Before the members below lose where they came from
    const objects = rewriteV1Objects(j, root, context)
    const names = rewriteCerberusImports(j, root, context, {
      table: RENAME_TABLE,
      members: MEMBER_RENAMES,
      deepPaths: DEEP_PATH_RENAMES,
      deepMoves: DEEP_PATH_MOVES,
    })
    return props || children || objects || names
  },
)
