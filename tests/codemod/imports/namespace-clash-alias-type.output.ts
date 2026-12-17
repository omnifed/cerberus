import type { NumberInputRootProps } from '@cerberus-design/react'
import type { NumberInput as CerberusNumberInput } from '@cerberus-design/react'

// A type-only use, next to a local type of the same name
export type NumberInput = { value: number }
export type Root = typeof CerberusNumberInput.Root
export type Props = NumberInputRootProps & NumberInput
