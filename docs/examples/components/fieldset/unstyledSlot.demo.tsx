import { Box } from '@/styled-system/jsx'
import { Field, Fieldset, Input } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Box w="1/2">
      <Fieldset.Root invalid>
        <Fieldset.Legend
          color="danger.text.initial"
          textStyle="heading-sm"
          textTransform="uppercase"
          unstyled
        >
          Cerberus Forever
        </Fieldset.Legend>
        <Fieldset.HelperText>
          The helper text keeps its recipe styles.
        </Fieldset.HelperText>

        <Box paddingBlock="lg" w="full">
          <Field label="What is your display name?">
            <Input name="unstyled-slot-display-name" />
          </Field>
        </Box>

        <Fieldset.ErrorText
          bgColor="danger.bg.initial"
          color="danger.text.100"
          p="md"
          rounded="sm"
          textStyle="body-sm"
          unstyled
        >
          Fix the fields in this group to continue.
        </Fieldset.ErrorText>
      </Fieldset.Root>
    </Box>
  )
}
