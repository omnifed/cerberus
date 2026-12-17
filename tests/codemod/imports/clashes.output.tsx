// TODO(cerberus-v2): Thead is Table.Header in v2, but Table is already a name in this file. Rename one and update the import. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces
// TODO(cerberus-v2): Tbody is Table.Body in v2, but Table is already a name in this file. Rename one and update the import. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces
// TODO(cerberus-v2): DialogHeadingProps is DialogTitleProps in v2, but DialogTitleProps is already a name in this file. Rename one and update the import. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces
import { Thead, Tbody, DialogHeadingProps } from '@cerberus-design/react'
import { Table } from './my-table'

type DialogTitleProps = { title: string }

export function Users() {
  return (
    <Table>
      <Thead />
      <Tbody />
    </Table>
  )
}

export type Props = DialogHeadingProps & DialogTitleProps
