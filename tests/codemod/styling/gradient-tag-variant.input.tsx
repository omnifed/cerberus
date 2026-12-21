import type { TagVariant, TagVariantProps } from 'styled-system/recipes'

export interface GradeTagProps {
  usage: TagVariant['usage']
  gradient?: TagVariant['gradient']
  palette?: TagVariant['palette']
}

export type Gradient = NonNullable<TagVariantProps['gradient']>
