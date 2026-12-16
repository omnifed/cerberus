/**
 * Codemods that move a Cerberus v1 app to v2.
 * @module
 */
export type { Edit, Flag, Transform, TransformContext } from './types'
export { GUIDE_URL, guide } from './guide'
export { imports } from './transforms/v2/imports'
export {
  DEEP_PATH_MOVES,
  DEEP_PATH_RENAMES,
  MEMBER_RENAMES,
  PROP_MEMBER_RENAMES,
  RENAME_TABLE,
  type Target,
} from './transforms/v2/rename-table'
