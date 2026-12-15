import { Box } from '@/styled-system/jsx'
import { Field, Input } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Box w="1/2">
      <Field
        ids={{ control: 'unstyledField' }}
        label="First name"
        helperText="Every part of this field is unstyled."
        required
        unstyled
      >
        <Input name="unstyled-first-name" placeholder="Type here" />
      </Field>
    </Box>
  )
}
