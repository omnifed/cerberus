import { Marquee, Marquee as Ticker } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// Without edges, v2 renders no edge; v1 rendered it in the content
export const Edge = () => (
  // TODO(cerberus-v2): v1 Marquee rendered its children inside its scrolling content. v2 Marquee reads a direct Edge, Viewport or Content child as that part: an Edge child only styles the edges the edges prop turns on, and renders nothing without it, and a Viewport child's children are dropped. Set edges, or move the child into a Marquee.Item. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [marquee-part-child]
  <Marquee>
    <Marquee.Edge side="start" />
    <Marquee.Item>News</Marquee.Item>
  </Marquee>
)

// With edges, v2 patches both built-in edges instead
export const Edges = () => (
  // TODO(cerberus-v2): v1 Marquee rendered its children inside its scrolling content. v2 Marquee reads a direct Edge, Viewport or Content child as that part: an Edge child only styles the edges the edges prop turns on, and renders nothing without it, and a Viewport child's children are dropped. Set edges, or move the child into a Marquee.Item. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [marquee-part-child]
  <Ticker edges="both">
    <>
      <C.Marquee.Edge className="fade" />
    </>
  </Ticker>
)

// A viewport with children, which v2 drops, with a spread
export const Viewport = (props: any) => (
  // TODO(cerberus-v2): v1 Marquee rendered its children inside its scrolling content. v2 Marquee reads a direct Edge, Viewport or Content child as that part: an Edge child only styles the edges the edges prop turns on, and renders nothing without it, and a Viewport child's children are dropped. Set edges, or move the child into a Marquee.Item. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [marquee-part-child]
  <C.Marquee {...props}>
    <Marquee.Viewport>
      <Marquee.Item>News</Marquee.Item>
    </Marquee.Viewport>
  </C.Marquee>
)

// Near misses: items, and an edge nested in an item
export const NearMiss = () => (
  <Marquee edges="both">
    <Marquee.Item>News</Marquee.Item>
    <Marquee.Item>
      <Marquee.Edge />
    </Marquee.Item>
  </Marquee>
)
