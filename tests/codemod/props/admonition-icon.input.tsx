// v2 Admonition reads its icon from an <Admonition.Indicator> child: icon
// is deprecated. v1 showed the icon when it was truthy and the palette avatar
// otherwise, so an icon that's always truthy or nullish moves to that child.
import { Information, Warning } from '@carbon/icons-react'
import { Admonition } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

declare const level: 'info' | 'warning' | null
declare const custom: React.ReactNode

export const Moved = () => (
  <>
    <Admonition heading="Careful" icon={<Warning />}>
      Content body
    </Admonition>
    <Admonition icon={<Information size={24} />} palette="info" />
    <C.Admonition icon="!">Inline</C.Admonition>
    <Admonition
      heading="Choice"
      icon={level === 'info' ? <Information /> : level ? <Warning /> : null}
    >
      <p>Content body</p>
    </Admonition>
    <Admonition icon={custom || <Warning />}></Admonition>
    <Admonition icon={level ? (<Warning /> as React.ReactNode) : undefined} />
  </>
)

// Flagged: an icon that can be falsy, an Indicator child already there, a
// spread, or a children prop
export const Flagged = (props: object) => (
  <>
    <Admonition icon={custom}>Content body</Admonition>
    <Admonition icon={level && <Warning />}>Content body</Admonition>
    <Admonition icon={<Warning />}>
      <Admonition.Indicator className="big" />
      Content body
    </Admonition>
    <Admonition {...props} icon={<Warning />} />
    <Admonition icon={<Warning />} children="Content body" />
  </>
)

// Text next to elements keeps its spaces when the children are reprinted
export const Spaces = () => (
  <Admonition icon={<Warning />}>
    Read <b>this</b> first, then
    the rest.
  </Admonition>
)

// An icon over several lines keeps them inside the Indicator
export const Multiline = () => (
  <Admonition
    palette="warning"
    icon={
      <Information
        size={16}
        aria-label="Information"
      />
    }
    heading="Heads up"
  >
    Content body
  </Admonition>
)
