// v1 Table parts dropped decoration and size: both style only the table's
// root. They move to the Table, which v1's Table.Root becomes.
import { Table, TableParts, Tbody, Td, Tr } from '@cerberus-design/react'
import { Table as CerberusTable } from '@cerberus-design/react'

export const Zebra = () => (
  <CerberusTable.Root caption="Zebra" sticky>
    <CerberusTable.Body decoration="zebra">
      <CerberusTable.Row>
        <CerberusTable.Cell size="sm">Cell</CerberusTable.Cell>
      </CerberusTable.Row>
    </CerberusTable.Body>
  </CerberusTable.Root>
)

// The root already sets the same value: the part's is dropped
export const Same = () => (
  <Table.Root caption="Same" decoration="zebra">
    <TableParts.Body decoration="zebra">
      <Tr>
        <Td>Cell</Td>
      </Tr>
    </TableParts.Body>
  </Table.Root>
)

// Another value on the root, or no root in this JSX: flagged
export const Conflict = () => (
  <Table.Root caption="Conflict" size="lg">
    <Tbody>
      <Tr size="sm">
        <Td>Cell</Td>
      </Tr>
    </Tbody>
  </Table.Root>
)

export const Rows = () => (
  <Tbody decoration="zebra">
    <Tr>
      <Td>Cell</Td>
    </Tr>
  </Tbody>
)
