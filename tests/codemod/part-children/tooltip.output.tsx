import { Information } from '@carbon/icons-react'
import { IconButton, Tooltip } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// Text children: v2 renders no trigger, so they go in the button v1 rendered
export const Text = () => (
  <Tooltip content="Tip">
    <Tooltip.Trigger asChild><button>Hover me</button></Tooltip.Trigger>
  </Tooltip>
)

// An icon child with props, aliased, through a fragment: v2 would make the
// icon the trigger
export const Icon = () => (
  <Tooltip content="Tip">
    <>
      <Tooltip.Trigger aria-label="More" data-testid="more" asChild>
        <button>
          <Information />
        </button>
      </Tooltip.Trigger>
    </>
  </Tooltip>
)

// Text and an icon over two lines, ending on the icon
export const Mixed = () => (
  <Tooltip content="Tip">
    <Tooltip.Trigger asChild>
      <button>
        More <Information /></button>
    </Tooltip.Trigger>
  </Tooltip>
)

// Self-closing, from the parts object under a namespace import
export const Empty = () => (
  <C.Tooltip content="Tip">
    <C.Tooltip.Trigger asChild><button /></C.Tooltip.Trigger>
  </C.Tooltip>
)

// A spread could hold asChild or children: flagged
export const Spread = (props: object) => (
  // TODO(cerberus-v2): v1 Tooltip made a direct TooltipTrigger child its trigger: one button with both sets of props. v2 Tooltip reads it as props for its own trigger and renders that child's children as the trigger, with asChild: text renders no trigger, and an icon becomes the trigger without a button. Put the content in an element (<Tooltip.Trigger asChild><button>…</button></Tooltip.Trigger>), or pass it to Tooltip directly. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#tooltip [tooltip-part-child]
  <Tooltip content="Tip">
    <Tooltip.Trigger {...props}>Hover me</Tooltip.Trigger>
  </Tooltip>
)

// asChild that isn't a literal, or children as a prop: flagged
export const NotLiteral = ({ asChild }: { asChild: boolean }) => (
  <>
    {/* TODO(cerberus-v2): v1 Tooltip made a direct TooltipTrigger child its trigger: one button with both sets of props. v2 Tooltip reads it as props for its own trigger and renders that child's children as the trigger, with asChild: text renders no trigger, and an icon becomes the trigger without a button. Put the content in an element (<Tooltip.Trigger asChild><button>…</button></Tooltip.Trigger>), or pass it to Tooltip directly. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#tooltip [tooltip-part-child] */}
    <Tooltip content="Tip">
      <Tooltip.Trigger asChild={asChild}>
        <button>More</button>
      </Tooltip.Trigger>
    </Tooltip>
    {/* TODO(cerberus-v2): v1 Tooltip made a direct TooltipTrigger child its trigger: one button with both sets of props. v2 Tooltip reads it as props for its own trigger and renders that child's children as the trigger, with asChild: text renders no trigger, and an icon becomes the trigger without a button. Put the content in an element (<Tooltip.Trigger asChild><button>…</button></Tooltip.Trigger>), or pass it to Tooltip directly. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#tooltip [tooltip-part-child] */}
    <Tooltip content="Tip">
      <Tooltip.Trigger children="Hover me" />
    </Tooltip>
  </>
)

// Another part was inside the trigger in v1; v2 places it as its own
export const Content = () => (
  // TODO(cerberus-v2): v1 Tooltip made a direct TooltipTrigger child its trigger: one button with both sets of props. v2 Tooltip reads it as props for its own trigger and renders that child's children as the trigger, with asChild: text renders no trigger, and an icon becomes the trigger without a button. Put the content in an element (<Tooltip.Trigger asChild><button>…</button></Tooltip.Trigger>), or pass it to Tooltip directly. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#tooltip [tooltip-part-child]
  <Tooltip content="Tip">
    <Tooltip.Content>Tip</Tooltip.Content>
  </Tooltip>
)

// One of two triggers: flagged
export const Conditional = ({ on }: { on: boolean }) => (
  // TODO(cerberus-v2): v1 Tooltip made a direct TooltipTrigger child its trigger: one button with both sets of props. v2 Tooltip reads it as props for its own trigger and renders that child's children as the trigger, with asChild: text renders no trigger, and an icon becomes the trigger without a button. Put the content in an element (<Tooltip.Trigger asChild><button>…</button></Tooltip.Trigger>), or pass it to Tooltip directly. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#tooltip [tooltip-part-child]
  <Tooltip content="Tip">
    {on ? (
      <Tooltip.Trigger>On</Tooltip.Trigger>
    ) : (
      <Tooltip.Trigger>Off</Tooltip.Trigger>
    )}
  </Tooltip>
)

// Near misses: a trigger child with asChild passed its props down in v1 too,
// an icon child is Tooltip's own trigger, and a trigger outside Tooltip
export const NearMiss = () => (
  <>
    <Tooltip content="Tip">
      <Tooltip.Trigger asChild>
        <IconButton ariaLabel="More">
          <Information />
        </IconButton>
      </Tooltip.Trigger>
    </Tooltip>
    <C.Tooltip content="Tip">
      <C.Tooltip.Trigger asChild={true}>
        <button>More</button>
      </C.Tooltip.Trigger>
    </C.Tooltip>
    <Tooltip content="Tip">
      <Information />
    </Tooltip>
    <Tooltip.Root>
      <Tooltip.Trigger>Hover me</Tooltip.Trigger>
    </Tooltip.Root>
  </>
)

// The space after an element inside the trigger is kept in the button
export const Spaces = () => (
  <Tooltip content="Tip">
    <Tooltip.Trigger asChild><button>Hover <b>here</b>{' '}now</button></Tooltip.Trigger>
  </Tooltip>
)
