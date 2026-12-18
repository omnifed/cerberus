// v1 Table parts dropped decoration and size: both style only the table's
// root. They move to the Table, which v1's Table.Root becomes.
import { Table } from '@cerberus-design/react'
import { Table as CerberusTable } from '@cerberus-design/react'

export const Zebra = () => (
  <CerberusTable caption="Zebra" sticky decoration="zebra" size="sm">
    <CerberusTable.Body>
      <CerberusTable.Row>
        <CerberusTable.Cell>Cell</CerberusTable.Cell>
      </CerberusTable.Row>
    </CerberusTable.Body>
  </CerberusTable>
)

// The root already sets the same value: the part's is dropped
export const Same = () => (
  <Table caption="Same" decoration="zebra">
    <Table.Body>
      <Table.Row>
        <Table.Cell>Cell</Table.Cell>
      </Table.Row>
    </Table.Body>
  </Table>
)

// Another value on the root, or no root in this JSX: flagged
export const Conflict = () => (
  <Table caption="Conflict" size="lg">
    <Table.Body>
      {/* TODO(cerberus-v2): size moved from <Table.Row> to <Table> in v2, and the Table already sets it: keep one. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#variant-props-on-parts [variant-root-conflict] */}
      <Table.Row size="sm">
        <Table.Cell>Cell</Table.Cell>
      </Table.Row>
    </Table.Body>
  </Table>
)

export const Rows = () => (
  // TODO(cerberus-v2): decoration moved from <Table.Body> to <Table> in v2: move it to the Table around this Table.Body. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#variant-props-on-parts [variant-root-missing]
  <Table.Body decoration="zebra">
    <Table.Row>
      <Table.Cell>Cell</Table.Cell>
    </Table.Row>
  </Table.Body>
)
