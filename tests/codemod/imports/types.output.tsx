import type { ComponentProps } from 'react'
import type { DialogTitleProps, TableHeaderProps } from '@cerberus-design/react'
import { Table, type SliderRootProviderProps } from '@cerberus-design/react'

interface HeadProps extends TableHeaderProps {
  sticky?: boolean
}

type TitleProps = DialogTitleProps & { level: 2 | 3 }
type Head = ComponentProps<typeof Table.Header>

export function Header(props: HeadProps & { slider: SliderRootProviderProps }) {
  return <Table.Header {...props} />
}
