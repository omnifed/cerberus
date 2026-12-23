import { FieldRoot } from '@cerberus-design/react'
import type { ReactNode } from 'react'

export function Section(props: { label: string; children: ReactNode }) {
  return <FieldRoot aria-label={props.label}>{props.children}</FieldRoot>
}
