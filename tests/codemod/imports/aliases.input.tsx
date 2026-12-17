import { Table as T, Tbody, Thead as Head, DialogHeadingProps as TitleProps } from '@cerberus-design/react'

export function Users(props: { title: TitleProps }) {
  return (
    <T.Root>
      <Head />
      <Tbody />
    </T.Root>
  )
}
