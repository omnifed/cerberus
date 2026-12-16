/** The whole v2 group, in the order the CLI runs it. */
import { TRANSFORM_GROUPS } from '@cerberus-design/codemod'
import { describeFixtures } from '../utils/fixtures'
import { chain } from '../utils/chain'

describeFixtures(chain('v2', TRANSFORM_GROUPS.v2), import.meta.dir)
