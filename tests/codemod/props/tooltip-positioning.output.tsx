import { Tooltip, Tooltip as Tip } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

declare const base: { gutter: number }
declare const options: { placement: 'left' }

// v1 used the object as given, so Ark's bottom applied: kept with placement
export const Literal = () => (
  <>
    <Tooltip content="Tip" positioning={{
      placement: 'bottom',
      gutter: 12,
    }}>
      <span>?</span>
    </Tooltip>
    <Tip content="Tip" positioning={{
      placement: 'bottom',
    }} />
    <C.Tooltip
      content="Tip"
      positioning={{
        placement: 'bottom',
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
    {/* TODO(cerberus-v2): v1 Tooltip used positioning as given, so without a placement Ark's bottom applied. v2 Tooltip adds placement: 'top' unless positioning sets one, and this positioning isn't a literal object the codemod can check: set placement in it (bottom keeps the v1 position). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#tooltip [tooltip-positioning-placement] */}
    <Tooltip content="Tip" positioning={{ ...base, flip: false }}>
      <span>?</span>
    </Tooltip>
    {/* TODO(cerberus-v2): v1 Tooltip used positioning as given, so without a placement Ark's bottom applied. v2 Tooltip adds placement: 'top' unless positioning sets one, and this positioning isn't a literal object the codemod can check: set placement in it (bottom keeps the v1 position). https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#tooltip [tooltip-positioning-placement] */}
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
