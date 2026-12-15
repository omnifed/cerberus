import { Box } from '@/styled-system/jsx'
import { Field } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Box w="1/2">
      <Field.Root ids={{ control: 'unstyledSlotTextarea' }}>
        <Field.Label
          color="danger.text.initial"
          textStyle="heading-2xs"
          textTransform="uppercase"
          unstyled
        >
          Comments
        </Field.Label>
        <Field.Textarea
          bgColor="page.surface.200"
          borderInlineStart="4px solid"
          borderColor="danger.border.initial"
          color="page.text.initial"
          minH="6.5rem"
          p="md"
          w="full"
          _focusVisible={{
            outline: '2px solid',
            outlineColor: 'action.border.focus',
          }}
          unstyled
        />
        <Field.HelperText>
          The helper text keeps its recipe styles.
        </Field.HelperText>
      </Field.Root>
    </Box>
  )
}
