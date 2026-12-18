import {
  Field,
  Field as FormField,
  FieldErrorText,
  FieldHelperText,
  FieldLabel,
  FieldParts,
  FieldRequiredIndicator,
  Input,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 rendered the helper text in place; v2 moves it to the helper row
export const Helper = () => (
  <Field>
    <Input />
    <FieldHelperText>We never share it</FieldHelperText>
  </Field>
)

// An error text behind a condition, under an alias
export const ErrorText = ({ error }: { error?: string }) => (
  <FormField invalid={Boolean(error)}>
    <Input />
    {error && <FieldErrorText>{error}</FieldErrorText>}
  </FormField>
)

// A label after the input moves above it
export const LabelLast = () => (
  <Field>
    <Input />
    <FieldLabel>Email</FieldLabel>
  </Field>
)

// Two labels, or one next to the label prop: v2 keeps one
export const TwoLabels = () => (
  <>
    <Field>
      <>
        <FieldLabel>Email</FieldLabel>
        <FieldParts.Label>Work email</FieldParts.Label>
      </>
      <Input />
    </Field>
    <Field label="Email">
      <FieldLabel>Email</FieldLabel>
      <Input />
    </Field>
  </>
)

// A spread could set label or hideLabel; a self-closing label is empty
export const Uncertain = (props: any) => (
  <>
    <Field {...props}>
      <FieldLabel>Email</FieldLabel>
      <Input />
    </Field>
    <C.Field>
      <C.FieldLabel />
      <C.Input />
    </C.Field>
  </>
)

// A required indicator, self-closing, with mixed flat and namespace use
export const Required = () => (
  <Field required>
    <FieldLabel>Email</FieldLabel>
    <C.FieldRequiredIndicator />
    <FieldRequiredIndicator />
    <Input />
  </Field>
)

// Near misses: one label first renders as v1 did, and so do inputs and a
// label nested in a div
export const NearMiss = () => (
  <>
    <Field required>
      <FieldLabel>Email</FieldLabel>
      <Input />
    </Field>
    <Field label="Email" helperText="We never share it">
      <Input />
      <div>
        <FieldLabel>Nested</FieldLabel>
      </div>
    </Field>
  </>
)
