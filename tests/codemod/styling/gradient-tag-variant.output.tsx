import type { TagVariant, GradientTagVariant, GradientTagVariantProps } from 'styled-system/recipes'

export interface GradeTagProps {
  usage: TagVariant['usage']
  gradient?: GradientTagVariant['gradient']
  palette?: TagVariant['palette']
}

export type Gradient = NonNullable<GradientTagVariantProps['gradient']>
