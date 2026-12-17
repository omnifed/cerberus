import type { Transform } from '../types'
import { config } from './v2/config'
import { imports } from './v2/imports'
import { props } from './v2/props'
import { styling } from './v2/styling'

/** The transform groups and their transforms, in the order they run. */
export const TRANSFORM_GROUPS: Record<string, Transform[]> = {
  v2: [imports, config, styling, props],
}

/** Every transform by name: `v2/imports`. */
export const TRANSFORMS: ReadonlyMap<string, Transform> = new Map(
  Object.values(TRANSFORM_GROUPS)
    .flat()
    .map((transform) => [transform.name, transform]),
)
