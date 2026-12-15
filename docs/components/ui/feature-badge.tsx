import type { TagProps } from '@cerberus-design/react'
import { getFeatureLifecycle } from '@/lib/versions'
import { LifecycleTag } from './lifecycle-tag'

export { FEATURES } from './lifecycle-tag'

type Props = TagProps & {
  since: string
}

export function FeatureBadge({ since, ...tagProps }: Props) {
  return <LifecycleTag state={getFeatureLifecycle(since)} {...tagProps} />
}
