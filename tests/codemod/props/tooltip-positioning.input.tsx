import { Tooltip, Tooltip as Tip } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

declare const base: { gutter: number }
declare const options: { placement: 'left' }

// v1 used the object as given, so Ark's bottom applied: kept with placement
export const Literal = () => (
  <>
    <Tooltip content="Tip" positioning={{ gutter: 12 }}>
      <span>?</span>
    </Tooltip>
    <Tip content="Tip" positioning={{}} />
    <C.Tooltip
      content="Tip"
      positioning={{
        gutter: 12,
        offset: { mainAxis: 4 },
      }}
    >
      <span>?</span>
    </C.Tooltip>
  </>
)

// A spread in the object, or not an object: flagged
export const Unsure = () => (
  <>
    <Tooltip content="Tip" positioning={{ ...base, flip: false }}>
      <span>?</span>
    </Tooltip>
    <Tip content="Tip" positioning={options} />
  </>
)

// Near misses: a placement (literal or quoted key, even next to a spread),
// no positioning, and a namespace's own Tooltip parts
export const NearMiss = () => (
  <>
    <Tooltip content="Tip" positioning={{ placement: 'left', gutter: 4 }} />
    <Tooltip content="Tip" positioning={{ ...base, 'placement': 'top' }} />
    <Tooltip content="Tip" />
    <C.Tooltip.Root positioning={{ gutter: 4 }} />
  </>
)
