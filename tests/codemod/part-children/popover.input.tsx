import {
  Button,
  Popover,
  PopoverArrow,
  PopoverParts,
  PopoverPositioner as Positioner,
  PopoverTitle,
  PopoverTrigger,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 put the trigger inside the content; v2 moves it out
export const Trigger = () => (
  <Popover>
    <PopoverTrigger asChild>
      <Button>Open</Button>
    </PopoverTrigger>
    <PopoverTitle>Title</PopoverTitle>
  </Popover>
)

// An aliased positioner with children, which v2 drops
export const Positioned = () => (
  <Popover trigger={<Button>Open</Button>}>
    <Positioner>
      <p>Body</p>
    </Positioner>
  </Popover>
)

// Self-closing arrows in a fragment, a namespace import and a spread
export const Arrow = (props: any) => (
  <C.Popover {...props}>
    <>
      <PopoverArrow />
      <PopoverParts.ArrowTip />
    </>
    <C.PopoverParts.Content className="wide" />
  </C.Popover>
)

// Near misses: the content parts v2 still renders as content
export const NearMiss = () => (
  <Popover trigger={<Button>Open</Button>} usage="arrow">
    <PopoverTitle>Title</PopoverTitle>
    <PopoverParts.Body>Body</PopoverParts.Body>
    <Popover.Footer>Footer</Popover.Footer>
  </Popover>
)
