/**
 * `v2/imports`: flat parts and `*Parts.X` become `Component.Part`, renamed
 * names and prop types follow the rename table, deep button imports move to
 * `/buttons`, and the parts of a component merge into one namespace import.
 */
import type { ASTPath, Collection, JSCodeshift } from 'jscodeshift'
import { guide } from '../../guide'
import type { TransformContext } from '../../types'
import { isCerberusSource, rewriteCerberusImports } from '../cerberus-imports'
import { jsTransform, lineOf } from '../js'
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
  ({ j, root, context }) => {
    flagPositionerChildren(j, root, context)
    return rewriteCerberusImports(j, root, context, {
      table: RENAME_TABLE,
      members: MEMBER_RENAMES,
      deepPaths: DEEP_PATH_RENAMES,
      deepMoves: DEEP_PATH_MOVES,
    })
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
  // Local name → v1 export, and namespace imports
  const named = new Map<string, string>()
  const namespaces = new Set<string>()
  root
    .find(j.ImportDeclaration)
    .filter((p: ASTPath<any>) => isCerberusSource(p.node.source.value))
    .forEach((p: ASTPath<any>) => {
      for (const s of p.node.specifiers ?? []) {
        if (s.type === 'ImportSpecifier')
          named.set(s.local.name, s.imported.name)
        if (s.type === 'ImportNamespaceSpecifier') namespaces.add(s.local.name)
      }
    })
  const v1Name = (name: any): string | undefined => {
    if (name.type === 'JSXIdentifier') return named.get(name.name)
    if (
      name.type === 'JSXMemberExpression' &&
      name.object.type === 'JSXIdentifier' &&
      namespaces.has(name.object.name)
    ) {
      return name.property.name
    }
    return undefined
  }
  /** Direct children, through fragments, as `extractParts` sees them. */
  const directChildren = (children: any[]): any[] =>
    children.flatMap((child) =>
      child.type === 'JSXFragment' ||
      (child.type === 'JSXElement' &&
        child.openingElement.name.type === 'JSXIdentifier' &&
        child.openingElement.name.name === 'Fragment')
        ? directChildren(child.children)
        : [child],
    )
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
      "MenuContent is Menu.ContentGroup in v2, which renders its own Menu.Positioner and reads a direct Menu.Positioner child as props for it, dropping that child's children. Move the positioner props onto an empty <Menu.Positioner /> and its children into Menu.ContentGroup.",
      guide('menu'),
    )
  })
}
