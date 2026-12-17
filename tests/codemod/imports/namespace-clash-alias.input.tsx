import type { ComponentProps } from 'react'
import {
  NumberInputControl,
  NumberInputInput,
  NumberInputParts,
  NumberInputRoot,
} from '@cerberus-design/react'

// The app's own wrapper takes the name: the namespace is imported as
// CerberusNumberInput
export function NumberInput(props: ComponentProps<typeof NumberInputRoot>) {
  return (
    <NumberInputRoot {...props}>
      <NumberInputControl>
        <NumberInputInput />
        <NumberInputParts.IncrementTrigger />
      </NumberInputControl>
    </NumberInputRoot>
  )
}
