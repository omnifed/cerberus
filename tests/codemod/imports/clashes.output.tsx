// TODO(cerberus-v2): DialogHeadingProps is DialogTitleProps in v2, but DialogTitleProps is already a name in this file. Rename one and update the import. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5-component-namespaces [rename-clash]
import { Table as CerberusTable, DialogHeadingProps } from '@cerberus-design/react'
import { Table } from './my-table'

type DialogTitleProps = { title: string }

export function Users() {
  return (
    <Table>
      <CerberusTable.Header />
      <CerberusTable.Body />
    </Table>
  )
}

export type Props = DialogHeadingProps & DialogTitleProps
