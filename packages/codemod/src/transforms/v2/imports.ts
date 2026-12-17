/**
 * `v2/imports`: flat parts and `*Parts.X` become `Component.Part`, renamed
 * names and prop types follow the rename table, deep button imports move to
 * `/buttons`, and the parts of a component merge into one namespace import.
 */
import { rewriteCerberusImports } from '../cerberus-imports'
import { jsTransform } from '../js'
import {
  DEEP_PATH_MOVES,
  DEEP_PATH_RENAMES,
  MEMBER_RENAMES,
  RENAME_TABLE,
} from './rename-table'

export const imports = jsTransform(
  {
    name: 'v2/imports',
    title: 'Imports',
    summary: 'Namespaces, renamed parts, deep import paths',
    sections: ['5-component-namespaces', 'types', 'menu'],
    description:
      'Flat parts and *Parts objects → Component.Part, renamed exports and prop types, moved deep imports',
  },
  ({ j, root, context }) =>
    rewriteCerberusImports(j, root, context, {
      table: RENAME_TABLE,
      members: MEMBER_RENAMES,
      deepPaths: DEEP_PATH_RENAMES,
      deepMoves: DEEP_PATH_MOVES,
    }),
)
