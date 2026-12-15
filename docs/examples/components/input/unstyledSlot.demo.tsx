import { Search } from '@carbon/icons-react'
import { Box } from '@/styled-system/jsx'
import { Field, Input } from '@cerberus-design/react'

export function UnstyledSlotDemo() {
  return (
    <Box w="1/2">
      <Field.Root ids={{ control: 'unstyledSlotInput' }}>
        <Field.Label
          color="danger.text.initial"
          textStyle="heading-2xs"
          textTransform="uppercase"
          unstyled
        >
          Search
        </Field.Label>
        <Input
          bgColor="page.surface.200"
          borderBottom="2px solid"
          borderColor="danger.border.initial"
          color="page.text.initial"
          h="10"
          paddingInlineEnd="md"
          paddingInlineStart="10"
          placeholder="Search for anything"
          startIcon={<Search />}
          w="full"
          _focusVisible={{
            outline: '2px solid',
            outlineColor: 'action.border.focus',
          }}
          unstyled
        />
      </Field.Root>
    </Box>
  )
}
