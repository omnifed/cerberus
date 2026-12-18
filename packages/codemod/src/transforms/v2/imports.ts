/**
 * `v2/imports`: flat parts and `*Parts.X` become `Component.Part`, renamed
 * names and prop types follow the rename table, deep button imports move to
 * `/buttons`, and the parts of a component merge into one namespace import.
 */
import type { ASTPath, Collection, JSCodeshift } from 'jscodeshift'
import { guide } from '../../guide'
import type { TransformContext } from '../../types'
import { rewriteCerberusImports } from '../cerberus-imports'
import { jsTransform, lineOf } from '../js'
import {
  DEEP_PATH_MOVES,
  DEEP_PATH_RENAMES,
  MEMBER_RENAMES,
  RENAME_TABLE,
} from './rename-table'
import { directChildren, rewriteV1Objects, v1JsxNames } from './v1-objects'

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
    ],
    description:
      'Flat parts and *Parts objects → Component.Part, renamed exports and prop types, moved deep imports, MenuTrigger → Menu.Trigger asChild, v1 object members that changed',
  },
  ({ j, root, context }) => {
    flagPositionerChildren(j, root, context)
    // Before the members below lose where they came from
    const objects = rewriteV1Objects(j, root, context)
    const names = rewriteCerberusImports(j, root, context, {
      table: RENAME_TABLE,
      members: MEMBER_RENAMES,
      deepPaths: DEEP_PATH_RENAMES,
      deepMoves: DEEP_PATH_MOVES,
    })
    return objects || names
  },
)

/**
 * v1 `MenuContent` rendered its children inside the content. v2
 * `Menu.ContentGroup` reads a direct `Menu.Positioner` child as props for its
 * own positioner and drops that child's children, so a `MenuPositioner`
 * placed straight inside `MenuContent` (or in a fragment there) would lose
 * the menu items. The rename still happens; the spot is flagged.
 */
function flagPositionerChildren(
  j: JSCodeshift,
  root: Collection,
  context: TransformContext,
) {
  const v1Name = v1JsxNames(j, root)
  root.find(j.JSXElement).forEach((path: ASTPath<any>) => {
    if (v1Name(path.node.openingElement.name) !== 'MenuContent') return
    const positioner = directChildren(path.node.children).find(
      (child) =>
        child.type === 'JSXElement' &&
        v1Name(child.openingElement.name) === 'MenuPositioner',
    )
    if (!positioner) return
    context.flag(
      lineOf(path.node.openingElement),
      'menu-content-positioner',
      "MenuContent is Menu.ContentGroup in v2, which renders its own Menu.Positioner and reads a direct Menu.Positioner child as props for it, dropping that child's children. Move the positioner props onto an empty <Menu.Positioner /> and its children into Menu.ContentGroup.",
      guide('menu'),
    )
  })
}
