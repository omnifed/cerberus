import { Tuning } from '@carbon/icons-react'
import { IconButton } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <IconButton
      ariaLabel="custom button"
      bgColor="danger.bg.initial"
      color="danger.text.inverse"
      rounded="md"
      transform="skew(-10deg)"
      _hover={{
        bgColor: 'page.surface.inverse',
        color: 'page.text.inverse',
      }}
    >
      <Tuning />
    </IconButton>
  )
}
