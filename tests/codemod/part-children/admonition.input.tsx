import {
  Admonition,
  Admonition as Note,
  AdmonitionDescription,
  AdmonitionHeading,
  AdmonitionParts,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 nested the heading inside the description; v2 moves it above
export const Heading = () => (
  <Admonition palette="info">
    <AdmonitionHeading>Heads up</AdmonitionHeading>
    Read this first.
  </Admonition>
)

// An alias, a fragment and a self-closing indicator
export const Indicator = () => (
  <Note>
    <>
      <AdmonitionParts.Indicator />
    </>
    Body
  </Note>
)

// A namespace import with a spread, and mixed flat and namespace use
export const Namespaced = (props: any) => (
  <C.Admonition {...props}>
    <AdmonitionDescription>Body</AdmonitionDescription>
    <C.AdmonitionHeading>Title</C.AdmonitionHeading>
  </C.Admonition>
)

// Near misses: text and markup, a heading prop, and a nested heading
export const NearMiss = () => (
  <Admonition heading="Heads up">
    Read <strong>this</strong> first.
    <div>
      <AdmonitionHeading>Nested</AdmonitionHeading>
    </div>
  </Admonition>
)
