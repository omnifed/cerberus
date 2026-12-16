import { Table, Text } from '@cerberus-design/react'

export function One() {
  // TODO(cerberus-v2): Table.Root is only the wrapping div in v2: move caption and the table to <Table caption>. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#table
  return <Table.Root caption="Inline" />
}

export function Two({ tag }: { tag: 'h1' | 'h2' }) {
  return (
    <div>
      Some text
      {/* TODO(cerberus-v2): Text is deprecated and its as prop isn't a string literal: use cerberus.<element> (cerberus.h1, cerberus.p…). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#text-is-deprecated */}
      <Text as={tag}>Child</Text>
      <section>
        {/* TODO(cerberus-v2): Table.Root is only the wrapping div in v2: move caption and the table to <Table caption>. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#table */}
        <Table.Root
          sticky
          caption="Attribute line"
        />
      </section>
    </div>
  )
}

// TODO(cerberus-v2): Text is deprecated and its as prop isn't a string literal: use cerberus.<element> (cerberus.h1, cerberus.p…). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#text-is-deprecated
export const Three = ({ tag }: { tag: 'p' }) => <Text as={tag} />
