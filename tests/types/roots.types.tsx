/**
 * Type tests for the roots built with `withRootProvider` / `withProvider`
 * (#2922), and for the abstractions whose props are `Root & (A | B)` unions
 * with `?: never` members. `pnpm --filter tests lint:ts` compiles this file
 * with `strict: true` and with `strict: false`.
 */
import {
  Accordion,
  Avatar,
  Collapsible,
  Combobox,
  DatePicker,
  Dialog,
  IconButton,
  Menu,
  Popover,
  ProgressBar,
  Select,
  Tabs,
  Tooltip,
  createListCollection,
} from '@cerberus-design/react'

const collection = createListCollection({
  items: [{ label: 'One', value: 'one' }],
})

// Ark's presence and render-strategy props reach every root that has them
export const presence = [
  <Dialog.Root key="dialog" lazyMount unmountOnExit present open>
    x
  </Dialog.Root>,
  <Popover.Root key="popover" lazyMount unmountOnExit present>
    x
  </Popover.Root>,
  <Menu.Root key="menu" lazyMount unmountOnExit present>
    x
  </Menu.Root>,
  <Tooltip.Root key="tooltip" lazyMount unmountOnExit present>
    x
  </Tooltip.Root>,
  <Select.Root
    key="select"
    collection={collection}
    lazyMount
    unmountOnExit
    present
  >
    x
  </Select.Root>,
  <Combobox.Root
    key="combobox"
    collection={collection}
    lazyMount
    unmountOnExit
    present
  >
    x
  </Combobox.Root>,
  <DatePicker.Root key="date-picker" lazyMount unmountOnExit present>
    x
  </DatePicker.Root>,
  <Collapsible.Root key="collapsible" lazyMount unmountOnExit>
    x
  </Collapsible.Root>,
  <Tabs.Root key="tabs" lazyMount unmountOnExit>
    x
  </Tabs.Root>,
  <Accordion.Root key="accordion" lazyMount unmountOnExit>
    x
  </Accordion.Root>,
]

// Roots keep their recipe variants next to the Ark props
export const variants = [
  <Dialog.Root key="dialog" size="lg" lazyMount>
    x
  </Dialog.Root>,
  <Select.Root key="select" collection={collection} size="sm" unmountOnExit>
    x
  </Select.Root>,
]

export const invalidRoots = [
  // @ts-expect-error: not an Ark prop (Ark's is `lazyMount`)
  <Dialog.Root key="lazy-load" lazyLoad />,
  // @ts-expect-error: misspelled `unmountOnExit`
  <Dialog.Root key="unmount" unMountOnExit />,
  // @ts-expect-error: not a dialog size
  <Dialog.Root key="size" size="30%" />,
]

export const unions = [
  <IconButton
    key="label"
    ariaLabel="Add"
    palette="danger"
    usage="filled"
    size="sm"
  >
    +
  </IconButton>,
  <IconButton key="clipboard" clipboard palette="danger">
    +
  </IconButton>,
  <ProgressBar key="now" id="a" label="Upload" now={30} size="sm" />,
  <ProgressBar key="indeterminate" id="b" label="Upload" indeterminate />,
  <Avatar key="fallback" fallback="AB" size="md" />,
  <Avatar key="image" src="/a.png" alt="A" size="md" />,
]

export const invalidUnions = [
  // @ts-expect-error: a clipboard button is labelled for you
  <IconButton key="clipboard" clipboard ariaLabel="Copy" />,
  // @ts-expect-error: an indeterminate bar has no value
  <ProgressBar
    key="indeterminate"
    id="a"
    label="Upload"
    indeterminate
    now={30}
  />,
  // @ts-expect-error: an image needs `alt`
  <Avatar key="image" src="/a.png" fallback="A" />,
]
