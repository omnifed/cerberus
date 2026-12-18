import { Field, Field as FormField, Input } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 rendered the helper text in place; v2 moves it to the helper row
export const Helper = () => (
  // TODO(cerberus-v2): v1 Field rendered its children in place, between its label and its helper text. v2 Field reads a direct FieldLabel, FieldRequiredIndicator, FieldHelperText or FieldErrorText child as that part: it moves into the label or the helper row, a second label (or one next to the label prop) is dropped, and the helper text hides while invalid. Use the label, helperText and errorText props, or put one label first. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-part-child]
  <Field>
    <Input />
    <Field.HelperText>We never share it</Field.HelperText>
  </Field>
)

// An error text behind a condition, under an alias
export const ErrorText = ({ error }: { error?: string }) => (
  // TODO(cerberus-v2): v1 Field rendered its children in place, between its label and its helper text. v2 Field reads a direct FieldLabel, FieldRequiredIndicator, FieldHelperText or FieldErrorText child as that part: it moves into the label or the helper row, a second label (or one next to the label prop) is dropped, and the helper text hides while invalid. Use the label, helperText and errorText props, or put one label first. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-part-child]
  <FormField invalid={Boolean(error)}>
    <Input />
    {error && <Field.ErrorText>{error}</Field.ErrorText>}
  </FormField>
)

// A label after the input moves above it
export const LabelLast = () => (
  // TODO(cerberus-v2): v1 Field rendered its children in place, between its label and its helper text. v2 Field reads a direct FieldLabel, FieldRequiredIndicator, FieldHelperText or FieldErrorText child as that part: it moves into the label or the helper row, a second label (or one next to the label prop) is dropped, and the helper text hides while invalid. Use the label, helperText and errorText props, or put one label first. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-part-child]
  <Field>
    <Input />
    <Field.Label>Email</Field.Label>
  </Field>
)

// Two labels, or one next to the label prop: v2 keeps one
export const TwoLabels = () => (
  <>
    {/* TODO(cerberus-v2): v1 Field rendered its children in place, between its label and its helper text. v2 Field reads a direct FieldLabel, FieldRequiredIndicator, FieldHelperText or FieldErrorText child as that part: it moves into the label or the helper row, a second label (or one next to the label prop) is dropped, and the helper text hides while invalid. Use the label, helperText and errorText props, or put one label first. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-part-child] */}
    <Field>
      <>
        <Field.Label>Email</Field.Label>
        <Field.Label>Work email</Field.Label>
      </>
      <Input />
    </Field>
    {/* TODO(cerberus-v2): v1 Field rendered its children in place, between its label and its helper text. v2 Field reads a direct FieldLabel, FieldRequiredIndicator, FieldHelperText or FieldErrorText child as that part: it moves into the label or the helper row, a second label (or one next to the label prop) is dropped, and the helper text hides while invalid. Use the label, helperText and errorText props, or put one label first. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-part-child] */}
    <Field label="Email">
      <Field.Label>Email</Field.Label>
      <Input />
    </Field>
  </>
)

// A spread could set label or hideLabel; a self-closing label is empty
export const Uncertain = (props: any) => (
  <>
    {/* TODO(cerberus-v2): v1 Field rendered its children in place, between its label and its helper text. v2 Field reads a direct FieldLabel, FieldRequiredIndicator, FieldHelperText or FieldErrorText child as that part: it moves into the label or the helper row, a second label (or one next to the label prop) is dropped, and the helper text hides while invalid. Use the label, helperText and errorText props, or put one label first. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-part-child] */}
    <Field {...props}>
      <Field.Label>Email</Field.Label>
      <Input />
    </Field>
    {/* TODO(cerberus-v2): v1 Field rendered its children in place, between its label and its helper text. v2 Field reads a direct FieldLabel, FieldRequiredIndicator, FieldHelperText or FieldErrorText child as that part: it moves into the label or the helper row, a second label (or one next to the label prop) is dropped, and the helper text hides while invalid. Use the label, helperText and errorText props, or put one label first. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-part-child] */}
    <C.Field>
      <C.Field.Label />
      <C.Input />
    </C.Field>
  </>
)

// A required indicator, self-closing, with mixed flat and namespace use
export const Required = () => (
  // TODO(cerberus-v2): v1 Field rendered its children in place, between its label and its helper text. v2 Field reads a direct FieldLabel, FieldRequiredIndicator, FieldHelperText or FieldErrorText child as that part: it moves into the label or the helper row, a second label (or one next to the label prop) is dropped, and the helper text hides while invalid. Use the label, helperText and errorText props, or put one label first. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-part-child]
  <Field required>
    <Field.Label>Email</Field.Label>
    <C.Field.RequiredIndicator />
    <Field.RequiredIndicator />
    <Input />
  </Field>
)

// Near misses: one label first renders as v1 did, and so do inputs and a
// label nested in a div
export const NearMiss = () => (
  <>
    <Field required>
      <Field.Label>Email</Field.Label>
      <Input />
    </Field>
    <Field label="Email" helperText="We never share it">
      <Input />
      <div>
        <Field.Label>Nested</Field.Label>
      </div>
    </Field>
  </>
)
