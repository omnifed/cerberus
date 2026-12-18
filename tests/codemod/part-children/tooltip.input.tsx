import { Information } from '@carbon/icons-react'
import {
  IconButton,
  Tooltip,
  TooltipContent,
  TooltipParts,
  TooltipTrigger,
  TooltipTrigger as Trigger,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// Text children: v2 renders no trigger, so they go in the button v1 rendered
export const Text = () => (
  <Tooltip content="Tip">
    <TooltipTrigger>Hover me</TooltipTrigger>
  </Tooltip>
)

// An icon child with props, aliased, through a fragment: v2 would make the
// icon the trigger
export const Icon = () => (
  <Tooltip content="Tip">
    <>
      <Trigger aria-label="More" data-testid="more">
        <Information />
      </Trigger>
    </>
  </Tooltip>
)

// Text and an icon over two lines, ending on the icon
export const Mixed = () => (
  <Tooltip content="Tip">
    <TooltipTrigger>
      More <Information /></TooltipTrigger>
  </Tooltip>
)

// Self-closing, from the parts object under a namespace import
export const Empty = () => (
  <C.Tooltip content="Tip">
    <C.TooltipParts.Trigger />
  </C.Tooltip>
)

// A spread could hold asChild or children: flagged
export const Spread = (props: object) => (
  <Tooltip content="Tip">
    <TooltipParts.Trigger {...props}>Hover me</TooltipParts.Trigger>
  </Tooltip>
)

// asChild that isn't a literal, or children as a prop: flagged
export const NotLiteral = ({ asChild }: { asChild: boolean }) => (
  <>
    <Tooltip content="Tip">
      <TooltipTrigger asChild={asChild}>
        <button>More</button>
      </TooltipTrigger>
    </Tooltip>
    <Tooltip content="Tip">
      <TooltipTrigger children="Hover me" />
    </Tooltip>
  </>
)

// Another part was inside the trigger in v1; v2 places it as its own
export const Content = () => (
  <Tooltip content="Tip">
    <TooltipContent>Tip</TooltipContent>
  </Tooltip>
)

// One of two triggers: flagged
export const Conditional = ({ on }: { on: boolean }) => (
  <Tooltip content="Tip">
    {on ? (
      <TooltipTrigger>On</TooltipTrigger>
    ) : (
      <TooltipTrigger>Off</TooltipTrigger>
    )}
  </Tooltip>
)

// Near misses: a trigger child with asChild passed its props down in v1 too,
// an icon child is Tooltip's own trigger, and a trigger outside Tooltip
export const NearMiss = () => (
  <>
    <Tooltip content="Tip">
      <TooltipTrigger asChild>
        <IconButton ariaLabel="More">
          <Information />
        </IconButton>
      </TooltipTrigger>
    </Tooltip>
    <C.Tooltip content="Tip">
      <C.TooltipTrigger asChild={true}>
        <button>More</button>
      </C.TooltipTrigger>
    </C.Tooltip>
    <Tooltip content="Tip">
      <Information />
    </Tooltip>
    <TooltipParts.Root>
      <TooltipTrigger>Hover me</TooltipTrigger>
    </TooltipParts.Root>
  </>
)

// The space after an element inside the trigger is kept in the button
export const Spaces = () => (
  <Tooltip content="Tip">
    <TooltipTrigger>Hover <b>here</b> now</TooltipTrigger>
  </Tooltip>
)
