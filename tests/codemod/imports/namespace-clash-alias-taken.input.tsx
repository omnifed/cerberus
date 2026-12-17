import { NumberInputRoot } from '@cerberus-design/react'
import { CerberusNumberInput } from './legacy'

// NumberInput and CerberusNumberInput are both taken: flagged
export const NumberInput = () => (
  <CerberusNumberInput>
    <NumberInputRoot />
  </CerberusNumberInput>
)
