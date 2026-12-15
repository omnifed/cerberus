import { Box } from '@/styled-system/jsx'
import { DatePicker, Field } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Box w="2/3">
      <Field>
        <DatePicker>
          <DatePicker.Label
            color="danger.text.initial"
            textStyle="label-sm"
            textTransform="uppercase"
            unstyled
          >
            Start date
          </DatePicker.Label>
          <DatePicker.InputGroup />
          <DatePicker.Calendar
            bgColor="page.surface.200"
            borderInlineStart="4px solid"
            borderColor="danger.border.initial"
            boxShadow="lg"
            p="md"
            zIndex="popover"
            unstyled
          />
        </DatePicker>
      </Field>
    </Box>
  )
}
