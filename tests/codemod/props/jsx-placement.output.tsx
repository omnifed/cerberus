import { Accordion, Text } from '@cerberus-design/react'

export function One() {
  // TODO(cerberus-v2): Accordion.ItemGroup requires a value in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [accordion-item-group-value]
  return <Accordion.ItemGroup heading="Inline" />
}

export function Two({ tag }: { tag: 'h1' | 'h2' }) {
  return (
    <div>
      Some text
      {/* TODO(cerberus-v2): Text is deprecated and its as prop isn't a string literal: use cerberus.<element> (cerberus.h1, cerberus.p…). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#text-is-deprecated [text-as-dynamic] */}
      <Text as={tag}>Child</Text>
      <section>
        {/* TODO(cerberus-v2): size moved from <Accordion.ItemGroup> to <Accordion> in v2: move it to the Accordion around this Accordion.ItemGroup. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [variant-root-missing] */}
        {/* TODO(cerberus-v2): Accordion.ItemGroup requires a value in v2. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [accordion-item-group-value] */}
        <Accordion.ItemGroup
          heading="Attribute line"
          size="sm"
        />
      </section>
    </div>
  )
}

// TODO(cerberus-v2): Text is deprecated and its as prop isn't a string literal: use cerberus.<element> (cerberus.h1, cerberus.p…). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#text-is-deprecated [text-as-dynamic]
export const Three = ({ tag }: { tag: 'p' }) => <Text as={tag} />
