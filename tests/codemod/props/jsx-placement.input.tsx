import { Table, Text } from '@cerberus-design/react'

export function One() {
  return <Table.Root caption="Inline" />
}

export function Two({ tag }: { tag: 'h1' | 'h2' }) {
  return (
    <div>
      Some text
      <Text as={tag}>Child</Text>
      <section>
        <Table.Root
          sticky
          caption="Attribute line"
        />
      </section>
    </div>
  )
}

export const Three = ({ tag }: { tag: 'p' }) => <Text as={tag} />
