import { Accordion, Text } from '@cerberus-design/react'

export function One() {
  return <Accordion.ItemGroup heading="Inline" />
}

export function Two({ tag }: { tag: 'h1' | 'h2' }) {
  return (
    <div>
      Some text
      <Text as={tag}>Child</Text>
      <section>
        <Accordion.ItemGroup
          heading="Attribute line"
          size="sm"
        />
      </section>
    </div>
  )
}

export const Three = ({ tag }: { tag: 'p' }) => <Text as={tag} />
