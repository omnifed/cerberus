import { Box } from '@/styled-system/jsx'
import { Field, Fieldset, Input } from '@cerberus-design/react'

export function UnstyledDemo() {
  return (
    <Box w="1/2">
      <Fieldset
        legend="Update your profile"
        helperText="The fieldset parts have no recipe styles."
        unstyled
      >
        <Box paddingBlock="lg" w="full">
          <Field label="What is your display name?">
            <Input name="unstyled-display-name" />
          </Field>
        </Box>
      </Fieldset>
    </Box>
  )
}
