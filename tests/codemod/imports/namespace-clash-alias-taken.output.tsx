// TODO(cerberus-v2): NumberInputRoot is NumberInput.Root in v2, but NumberInput and CerberusNumberInput are already names in this file. Rename one and update the import. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [namespace-clash]
import { NumberInputRoot } from '@cerberus-design/react'
import { CerberusNumberInput } from './legacy'

// NumberInput and CerberusNumberInput are both taken: flagged
export const NumberInput = () => (
  <CerberusNumberInput>
    <NumberInputRoot />
  </CerberusNumberInput>
)
