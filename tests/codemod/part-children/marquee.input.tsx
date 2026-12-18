import {
  Marquee,
  Marquee as Ticker,
  MarqueeViewport,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// Without edges, v2 renders no edge; v1 rendered it in the content
export const Edge = () => (
  <Marquee>
    <Marquee.Edge side="start" />
    <Marquee.Item>News</Marquee.Item>
  </Marquee>
)

// With edges, v2 patches both built-in edges instead
export const Edges = () => (
  <Ticker edges="both">
    <>
      <C.Marquee.Edge className="fade" />
    </>
  </Ticker>
)

// A viewport with children, which v2 drops, with a spread
export const Viewport = (props: any) => (
  <C.Marquee {...props}>
    <MarqueeViewport>
      <Marquee.Item>News</Marquee.Item>
    </MarqueeViewport>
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
