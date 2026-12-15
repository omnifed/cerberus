# Notification API reference

The Notification component shows toast notifications created with the `toaster`.

Render one `<NotificationCenter>` (also available as `Notification.Center`) near the root of your app and call `toaster.create()` to show a notification, or render your own toasts inside Ark's `Toaster` with the primitives for full structural control. Create a toaster with other placement, gap or overlap options with `createToaster` and pass it to the center.

Import: `import { Notification } from '@cerberus-design/react'`

<!-- api-reference -->

## Parts

### Notification.Center (abstraction)

An abstraction that renders every toast of the `toaster` with its icon, title, description, optional action and close trigger; direct part children override that part in every toast

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `toaster` | `CreateToasterReturn` | No | `toaster` | The toaster whose toasts the center renders. |
| `unstyled` | `boolean` | No | `false` | Whether to remove the `toast` recipe styles from every part of every toast. The action button keeps its Button styles. |
| `children` | `ReactNode` | No | — | Direct `Notification.Root`, `Notification.Icon`, `Notification.Title`, `Notification.Description`, `Notification.ActionTrigger` or `Notification.CloseTrigger` children whose props are applied to that part in every toast. Other children are ignored. |

### Notification.Root (primitive)

The root container of the Notification component.

Selector: `[data-scope="toast"][data-part="root"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-state` | `"open"` \| `"closed"` |
| `data-type` | The type of the item. |
| `data-placement` | The placement of the toast. |
| `data-align` | Set by the component |
| `data-side` | The side of the trigger that the toast is positioned on. |
| `data-mounted` | Present when mounted. |
| `data-paused` | Present when paused. |
| `data-first` | Present when the state applies |
| `data-sibling` | Present when the state applies |
| `data-stack` | Present when the state applies |
| `data-overlap` | Present when overlapping. |

### Notification.Title (primitive)

The title primitive part of the Notification component.

Selector: `[data-scope="toast"][data-part="title"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

### Notification.Description (primitive)

The description primitive part of the Notification component.

Selector: `[data-scope="toast"][data-part="description"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

### Notification.ActionTrigger (primitive)

The action trigger primitive part of the Notification component.

Selector: `[data-scope="toast"][data-part="action-trigger"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

### Notification.CloseTrigger (primitive)

The close trigger primitive part of the Notification component.

Selector: `[data-scope="toast"][data-part="close-trigger"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

### Notification.Icon (primitive)

The icon part of the Notification component: a Cerberus recipe slot outside the Ark anatomy, rendered as a `<div>`.

Selector: `[data-scope="toast"][data-part="icon"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

### Notification.Context (primitive)

Exposes the Notification state to a render function. Renders no element.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `children` | `(context: UseToastContext) => ReactNode` | Yes | — |  |

## Context API

`Notification.Context` exposes the component's state and methods:

| Property | Type | Description |
| --- | --- | --- |
| `getCount` | `() => number` | The total number of toasts. |
| `getToasts` | `() => ToastProps[]` | The toasts. |
| `subscribe` | `(callback: (toasts: Options<O>[]) => void) => VoidFunction` | Subscribe to the toast group. |
