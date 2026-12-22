'use client'

import {
  Field,
  FieldLabel,
  FieldHelperText,
  Input,
} from '@cerberus-design/react'

export function EmailField() {
  return (
    <Field>
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <Input id="email" name="email" />
      <FieldHelperText id="email:help">We never share it.</FieldHelperText>
    </Field>
  )
}
