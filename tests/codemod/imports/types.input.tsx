import type { ComponentProps } from 'react'
import type { DialogHeadingProps, TheadProps } from '@cerberus-design/react'
import { Thead, type SliderProviderProps } from '@cerberus-design/react'

interface HeadProps extends TheadProps {
  sticky?: boolean
}

type TitleProps = DialogHeadingProps & { level: 2 | 3 }
type Head = ComponentProps<typeof Thead>

export function Header(props: HeadProps & { slider: SliderProviderProps }) {
  return <Thead {...props} />
}
