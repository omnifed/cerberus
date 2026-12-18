import { Button, Popover } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 put the trigger inside the content; v2 moves it out
export const Trigger = () => (
  // TODO(cerberus-v2): v1 Popover rendered its children inside its content, so this part was nested there. v2 Popover reads a direct PopoverTrigger, PopoverPositioner, PopoverContent, PopoverArrow or PopoverArrowTip child as that part: a trigger moves out of the content, an arrow child shows the arrow, and a positioner's children are dropped. Use the trigger prop, and keep the part only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [popover-part-child]
  <Popover>
    <Popover.Trigger asChild>
      <Button>Open</Button>
    </Popover.Trigger>
    <Popover.Title>Title</Popover.Title>
  </Popover>
)

// An aliased positioner with children, which v2 drops
export const Positioned = () => (
  // TODO(cerberus-v2): v1 Popover rendered its children inside its content, so this part was nested there. v2 Popover reads a direct PopoverTrigger, PopoverPositioner, PopoverContent, PopoverArrow or PopoverArrowTip child as that part: a trigger moves out of the content, an arrow child shows the arrow, and a positioner's children are dropped. Use the trigger prop, and keep the part only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [popover-part-child]
  <Popover trigger={<Button>Open</Button>}>
    <Popover.Positioner>
      <p>Body</p>
    </Popover.Positioner>
  </Popover>
)

// Self-closing arrows in a fragment, a namespace import and a spread
export const Arrow = (props: any) => (
  // TODO(cerberus-v2): v1 Popover rendered its children inside its content, so this part was nested there. v2 Popover reads a direct PopoverTrigger, PopoverPositioner, PopoverContent, PopoverArrow or PopoverArrowTip child as that part: a trigger moves out of the content, an arrow child shows the arrow, and a positioner's children are dropped. Use the trigger prop, and keep the part only for its props. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [popover-part-child]
  <C.Popover {...props}>
    <>
      <Popover.Arrow />
      <Popover.ArrowTip />
    </>
    <C.Popover.Content className="wide" />
  </C.Popover>
)

// Near misses: the content parts v2 still renders as content
export const NearMiss = () => (
  <Popover trigger={<Button>Open</Button>} usage="arrow">
    <Popover.Title>Title</Popover.Title>
    <Popover.Body>Body</Popover.Body>
    <Popover.Footer>Footer</Popover.Footer>
  </Popover>
)
