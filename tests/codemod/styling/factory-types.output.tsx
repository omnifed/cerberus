import { styled, type HTMLStyledProps } from 'styled-system/jsx'
import type { StyledComponent, StyledVariantProps } from 'styled-system/types'
import type { HTMLStyledProps as Props } from '../styled-system/jsx/factory.mjs'

export type CardProps = HTMLStyledProps<'div'> & Props<'span'>
export type Card = StyledComponent<'div'>
export type Variants = StyledVariantProps<typeof Card>
export const Box = styled.div
