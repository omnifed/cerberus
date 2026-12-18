import { Admonition, Admonition as Note } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 nested the heading inside the description; v2 moves it above
export const Heading = () => (
  // TODO(cerberus-v2): v1 Admonition rendered its children inside its description, so this part was nested there. v2 Admonition reads a direct AdmonitionIndicator, AdmonitionContent, AdmonitionHeading or AdmonitionDescription child as that part: a heading moves above the description, and a content or description child's children replace the text. Use the heading prop, or check the layout. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [admonition-part-child]
  <Admonition palette="info">
    <Admonition.Heading>Heads up</Admonition.Heading>
    Read this first.
  </Admonition>
)

// An alias, a fragment and a self-closing indicator
export const Indicator = () => (
  // TODO(cerberus-v2): v1 Admonition rendered its children inside its description, so this part was nested there. v2 Admonition reads a direct AdmonitionIndicator, AdmonitionContent, AdmonitionHeading or AdmonitionDescription child as that part: a heading moves above the description, and a content or description child's children replace the text. Use the heading prop, or check the layout. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [admonition-part-child]
  <Note>
    <>
      <Admonition.Indicator />
    </>
    Body
  </Note>
)

// A namespace import with a spread, and mixed flat and namespace use
export const Namespaced = (props: any) => (
  // TODO(cerberus-v2): v1 Admonition rendered its children inside its description, so this part was nested there. v2 Admonition reads a direct AdmonitionIndicator, AdmonitionContent, AdmonitionHeading or AdmonitionDescription child as that part: a heading moves above the description, and a content or description child's children replace the text. Use the heading prop, or check the layout. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [admonition-part-child]
  <C.Admonition {...props}>
    <Admonition.Description>Body</Admonition.Description>
    <C.Admonition.Heading>Title</C.Admonition.Heading>
  </C.Admonition>
)

// Near misses: text and markup, a heading prop, and a nested heading
export const NearMiss = () => (
  <Admonition heading="Heads up">
    Read <strong>this</strong> first.
    <div>
      <Admonition.Heading>Nested</Admonition.Heading>
    </div>
  </Admonition>
)
