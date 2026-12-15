import { Box } from '@/styled-system/jsx'
import { Field, Textarea } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Box w="1/2">
      <Field label="Comments" helperText="The textarea has no recipe styles.">
        <Textarea name="unstyled-comments" placeholder="Type here" unstyled />
      </Field>
    </Box>
  )
}
