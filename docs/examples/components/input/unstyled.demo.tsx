import { Box } from '@/styled-system/jsx'
import { Field, Input } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Box w="1/2">
      <Field label="Name" helperText="The input has no recipe styles.">
        <Input name="unstyled-name" placeholder="Type here" unstyled />
      </Field>
    </Box>
  )
}
