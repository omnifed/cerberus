import { Center, type CenterProps } from '@/styled-system/jsx'

/** A placeholder slide for the Carousel demos */
export function Slide(props: CenterProps) {
  return (
    <Center
      bgColor="page.bg.100"
      border="1px solid"
      borderColor="page.border.200"
      color="page.text.100"
      h="12rem"
      rounded="md"
      textStyle="heading-sm"
      {...props}
    />
  )
}
