import {
  type GradientTagProps,
  Tag,
  type TagProps,
} from '@cerberus-design/react'
import type { LifecycleState } from '@/lib/versions'

export const FEATURES = {
  NEW: 'New',
  PREVIEW: 'Preview',
}

type Props = TagProps & {
  state: LifecycleState
}

/**
 * The release tag for a feature's lifecycle state. It needs no Node APIs, so
 * client components (like the side nav) can render a precomputed state.
 */
export function LifecycleTag({ state, ...tagProps }: Props) {
  if (!state) return null

  if (state === 'preview') {
    return (
      <Tag usage="outlined" {...tagProps}>
        {FEATURES.PREVIEW}
      </Tag>
    )
  }

  return (
    <Tag
      gradient="amphiaraus-dark"
      usage="outlined"
      {...(tagProps as GradientTagProps)}
    >
      {FEATURES.NEW}
    </Tag>
  )
}
