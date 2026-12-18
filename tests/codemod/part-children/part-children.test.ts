/**
 * v2/imports flags direct children that v2 reads as a part of their
 * abstraction (`transforms/v2/part-children.ts`): one fixture per
 * abstraction, with aliases, spreads, fragments, self-closing children,
 * namespace imports, mixed flat and namespace use, and near misses that
 * render as v1 did.
 */
import { imports } from '@cerberus-design/codemod'
import { describeFixtures } from '../utils/fixtures'

describeFixtures(imports, import.meta.dir, { name: 'v2/imports part children' })
