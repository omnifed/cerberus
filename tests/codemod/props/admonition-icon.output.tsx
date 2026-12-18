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
    <Admonition heading="Careful">
      <Admonition.Indicator><Warning /></Admonition.Indicator>
      Content body
    </Admonition>
    <Admonition palette="info"><Admonition.Indicator><Information size={24} /></Admonition.Indicator></Admonition>
    <C.Admonition><C.Admonition.Indicator>{"!"}</C.Admonition.Indicator>Inline</C.Admonition>
    <Admonition heading="Choice">
      <Admonition.Indicator>{level === 'info' ? <Information /> : level ? <Warning /> : null}</Admonition.Indicator>
      <p>Content body</p>
    </Admonition>
    <Admonition><Admonition.Indicator>{custom || <Warning />}</Admonition.Indicator></Admonition>
    <Admonition><Admonition.Indicator>{level ? (<Warning /> as React.ReactNode) : undefined}</Admonition.Indicator></Admonition>
  </>
)

// Flagged: an icon that can be falsy, an Indicator child already there, a
// spread, or a children prop
export const Flagged = (props: object) => (
  <>
    {/* TODO(cerberus-v2): Admonition icon is deprecated in v2: pass an <Admonition.Indicator> child with the icon instead. v1 showed the palette avatar for a falsy icon, and v2 shows false, 0 or '' as an empty indicator, so render the child only when there's an icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [admonition-icon] */}
    <Admonition icon={custom}>Content body</Admonition>
    {/* TODO(cerberus-v2): Admonition icon is deprecated in v2: pass an <Admonition.Indicator> child with the icon instead. v1 showed the palette avatar for a falsy icon, and v2 shows false, 0 or '' as an empty indicator, so render the child only when there's an icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [admonition-icon] */}
    <Admonition icon={level && <Warning />}>Content body</Admonition>
    {/* TODO(cerberus-v2): Admonition icon is deprecated in v2, and this Admonition already has an <Admonition.Indicator> child, whose children v2 shows instead of the icon: move the icon into that child. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [admonition-icon] */}
    <Admonition icon={<Warning />}>
      <Admonition.Indicator className="big" />
      Content body
    </Admonition>
    {/* TODO(cerberus-v2): Admonition icon is deprecated in v2: pass an <Admonition.Indicator> child with the icon instead. v1 showed the palette avatar for a falsy icon, and v2 shows false, 0 or '' as an empty indicator, so render the child only when there's an icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [admonition-icon] */}
    <Admonition {...props} icon={<Warning />} />
    {/* TODO(cerberus-v2): Admonition icon is deprecated in v2: pass an <Admonition.Indicator> child with the icon instead. v1 showed the palette avatar for a falsy icon, and v2 shows false, 0 or '' as an empty indicator, so render the child only when there's an icon. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#7-prop-and-variant-changes [admonition-icon] */}
    <Admonition icon={<Warning />} children="Content body" />
  </>
)

// Text next to elements keeps its spaces when the children are reprinted
export const Spaces = () => (
  <Admonition>
    <Admonition.Indicator><Warning /></Admonition.Indicator>
    Read <b>this</b>{' '}first, then
    the rest.
  </Admonition>
)

// An icon over several lines keeps them inside the Indicator
export const Multiline = () => (
  <Admonition palette="warning" heading="Heads up">
    <Admonition.Indicator>
      <Information
        size={16}
        aria-label="Information"
      />
    </Admonition.Indicator>
    Content body
  </Admonition>
)
