import {
  Admonition,
  Field,
  FieldHelperText,
  Input,
} from '@cerberus-design/react'

// Two parts outside their root: v1 rendered them, v2 throws
export default function SignupPage() {
  return (
    <main>
      <Field label="Email">
        <Input name="email" />
      </Field>
      <FieldHelperText>We never share your email.</FieldHelperText>
      <Admonition palette="info">
        <FieldHelperText>Signing up takes a minute.</FieldHelperText>
      </Admonition>
    </main>
  )
}
