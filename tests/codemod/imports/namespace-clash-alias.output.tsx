import type { ComponentProps } from 'react'
import { NumberInput as CerberusNumberInput } from '@cerberus-design/react'

// The app's own wrapper takes the name: the namespace is imported as
// CerberusNumberInput
export function NumberInput(props: ComponentProps<typeof CerberusNumberInput.Root>) {
  return (
    <CerberusNumberInput.Root {...props}>
      <CerberusNumberInput.Control>
        <CerberusNumberInput.Input />
        <CerberusNumberInput.IncrementTrigger />
      </CerberusNumberInput.Control>
    </CerberusNumberInput.Root>
  )
}
