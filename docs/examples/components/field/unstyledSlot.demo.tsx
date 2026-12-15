'use client'

import { Box } from '@/styled-system/jsx'
import { Field, Input } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Box w="1/2">
      <Field
        ids={{ control: 'unstyledSlotField' }}
        label="Display name"
        helperText="The input keeps its recipe styles."
        required
      >
        <Field.Label
          color="danger.text.initial"
          display="flex"
          justifyContent="space-between"
          textStyle="heading-2xs"
          textTransform="uppercase"
          w="full"
          unstyled
        />
        <Input name="unstyled-slot-display-name" />
        <Field.HelperText
          borderInlineStart="4px solid"
          borderColor="danger.border.initial"
          color="page.text.200"
          fontStyle="italic"
          paddingInlineStart="sm"
          textStyle="body-sm"
          unstyled
        />
      </Field>
    </Box>
  )
}
