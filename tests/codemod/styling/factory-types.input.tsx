import { cerberus, type HTMLCerberusProps } from 'styled-system/jsx'
import type { CerberusComponent, CerberusVariantProps } from 'styled-system/types'
import type { HTMLCerberusProps as Props } from '../styled-system/jsx/factory.mjs'

export type CardProps = HTMLCerberusProps<'div'> & Props<'span'>
export type Card = CerberusComponent<'div'>
export type Variants = CerberusVariantProps<typeof Card>
export const Box = cerberus.div
