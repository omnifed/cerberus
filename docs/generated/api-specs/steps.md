# Steps API reference

The Steps component guides people through a task that has an order, such as a checkout, a setup wizard or a how-to guide. It shows every step, which ones are done, and the content of the current one.

Use `Steps.ItemGroup` for a numbered step that turns into a check when it's done, or compose the primitives for full structural control. It supports a vertical orientation, different palettes, and a `linear` mode where people can only move with the previous and next triggers. Set `count` to the number of steps.

Import: `import { Steps } from '@cerberus-design/react'`

<!-- api-reference -->

## Variants

Set on `Steps` or `Steps.Root`; they cascade to every part.

| Variant | Values | Default |
| --- | --- | --- |
| `palette` | `'action'` \| `'secondaryAction'` | `'action'` |

## Parts

### Steps.ItemGroup (abstraction)

An abstraction that renders one step in the list: its trigger, number or check, title, description and the line to the next step.

Also accepts all props of `Steps.Item`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `description` | `ReactNode` | No | — | A short line of text under the step's title. |
| `completedLabel` | `string` | No | `'completed'` | What screen readers hear after the title of a finished step. |

### Steps.Root (primitive)

The container. Holds the current step and provides the recipe variants to every part.

Selector: `[data-scope="steps"][data-part="root"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `palette` | `'action' \| 'secondaryAction'` | No | `'action'` | PandaCSS recipe variant for palette. |
| `id` | `string` | No | — | The unique identifier of the machine. |
| `ids` | `ElementIds` | No | — | The custom ids for the stepper elements |
| `step` | `number` | No | — | The controlled value of the stepper |
| `defaultStep` | `number` | No | `0` | The initial value of the stepper when rendered. Use when you don't need to control the value of the stepper. |
| `onStepChange` | `((details: StepChangeDetails) => void)` | No | — | Callback to be called when the value changes |
| `onStepComplete` | `VoidFunction` | No | — | Callback to be called when a step is completed |
| `linear` | `boolean` | No | `false` | If `true`, the stepper requires the user to complete the steps in order |
| `orientation` | `"horizontal" \| "vertical"` | No | `"horizontal"` | The orientation of the stepper |
| `count` | `number` | No | `1` | The total number of steps |
| `isStepValid` | `((index: number) => boolean)` | No | `() => true` | Whether a step is valid. Invalid steps block forward navigation in linear mode. |
| `isStepSkippable` | `((index: number) => boolean)` | No | `() => false` | Whether a step can be skipped during navigation. Skippable steps are bypassed when using next/prev. |
| `onStepInvalid` | `((details: StepInvalidDetails) => void)` | No | — | Called when navigation is blocked due to an invalid step. |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-orientation` | Mirrors the `orientation` prop |

| CSS variable | Description |
| --- | --- |
| `--percent` | The percent value for the Root. |

### Steps.List (primitive)

The list of steps.

Selector: `[data-scope="steps"][data-part="list"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-orientation` | Mirrors the `orientation` prop |

### Steps.Item (primitive)

One step in the list. Needs the `index`.

Selector: `[data-scope="steps"][data-part="item"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `index` | `number` | Yes | — |  |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-orientation` | Mirrors the `orientation` prop |
| `data-skippable` | Present when the state applies |
| `data-complete` | Present when the state applies |
| `data-current` | Present when the state applies |
| `data-incomplete` | Present when the state applies |

### Steps.Trigger (primitive)

The button that opens the step.

Selector: `[data-scope="steps"][data-part="trigger"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-state` | `"open"` \| `"closed"` |
| `data-orientation` | Mirrors the `orientation` prop |
| `data-complete` | Present when the trigger value is complete. |
| `data-current` | Present when current. |
| `data-incomplete` | Present when the state applies |

### Steps.Indicator (primitive)

The marker that shows the number or a check.

Selector: `[data-scope="steps"][data-part="indicator"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-complete` | Present when the indicator value is complete. |
| `data-current` | Present when current. |
| `data-incomplete` | Present when the state applies |

### Steps.Separator (primitive)

The line to the next step.

Selector: `[data-scope="steps"][data-part="separator"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-orientation` | Mirrors the `orientation` prop |
| `data-complete` | Present when the separator value is complete. |
| `data-current` | Present when current. |
| `data-incomplete` | Present when the state applies |

### Steps.Content (primitive)

A step's panel. Only the current step's panel shows.

Selector: `[data-scope="steps"][data-part="content"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `index` | `number` | Yes | — |  |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-state` | `"open"` \| `"closed"` |
| `data-orientation` | Mirrors the `orientation` prop |

### Steps.NextTrigger (primitive)

A button that moves to the next step.

Selector: `[data-scope="steps"][data-part="next-trigger"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

### Steps.PrevTrigger (primitive)

A button that moves to the previous step.

Selector: `[data-scope="steps"][data-part="prev-trigger"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

### Steps.Progress (primitive)

A progress bar of how many steps are done.

Selector: `[data-scope="steps"][data-part="progress"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-complete` | Present when the progress value is complete. |

### Steps.Title (primitive)

The step's name, inside the trigger.

Selector: `[data-scope="steps"][data-part="title"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

### Steps.Description (primitive)

A short line under the title, inside the trigger.

Selector: `[data-scope="steps"][data-part="description"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

### Steps.CompletedContent (primitive)

The panel that shows after the last step is done.

Selector: `[data-scope="steps"][data-part="content"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-state` | `"open"` \| `"closed"` |
| `data-orientation` | Mirrors the `orientation` prop |

### Steps.RootProvider (primitive)

The root container of the Steps component, driven by state created with `useSteps()`.

Selector: `[data-scope="steps"][data-part="root"]`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `palette` | `'action' \| 'secondaryAction'` | No | `'action'` | PandaCSS recipe variant for palette. |
| `value` | `UseStepsReturn` | Yes | — |  |
| `asChild` | `boolean` | No | `false` | Merges props and accessibility attributes onto the immediate child element instead of rendering a wrapper DOM node. |
| `unstyled` | `boolean` | No | `false` | Strips Cerberus PandaCSS recipe classes while preserving behavior and WAI-ARIA attributes. |
| `css` | `SystemStyleObject` | No | `undefined` | PandaCSS style object for custom atomic styling. All PandaCSS style props (e.g. p, bg, color) are also accepted. |

| Data attribute | Value |
| --- | --- |
| `data-orientation` | Mirrors the `orientation` prop |

| CSS variable | Description |
| --- | --- |
| `--percent` | The percent value for the Root. |

### Steps.Context (primitive)

Exposes the Steps state to a render function. Renders no element.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `children` | `(context: UseStepsContext) => ReactNode` | Yes | — |  |

### Steps.ItemContext (primitive)

Exposes the Steps item state to a render function. Renders no element.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `children` | `(context: UseStepsItemContext) => ReactNode` | Yes | — |  |

## Context API

`Steps.Context` and `useSteps()` expose the component's state and methods:

| Property | Type | Description |
| --- | --- | --- |
| `value` | `number` | The value of the stepper. |
| `percent` | `number` | The percentage of the stepper. |
| `count` | `number` | The total number of steps. |
| `hasNextStep` | `boolean` | Whether the stepper has a next step. |
| `hasPrevStep` | `boolean` | Whether the stepper has a previous step. |
| `isCompleted` | `boolean` | Whether the stepper is completed. |
| `isStepValid` | `(index: number) => boolean` | Check if a specific step is valid (lazy evaluation). |
| `isStepSkippable` | `(index: number) => boolean` | Check if a specific step can be skipped. |
| `setStep` | `(step: number) => void` | Function to set the value of the stepper. |
| `goToNextStep` | `VoidFunction` | Function to go to the next step. |
| `goToPrevStep` | `VoidFunction` | Function to go to the previous step. |
| `resetStep` | `VoidFunction` | Function to go to reset the stepper. |
| `getItemState` | `(props: ItemProps) => ItemState` | Returns the state of the item at the given index. |

## Accessibility

Follows the [Tabs WAI-ARIA pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).

| Key | Description |
| --- | --- |
| `Tab` | Moves focus through the steps, then into the current panel. In `linear` mode only the current step takes focus. |
| `Space` | When focus is on a step, opens it. Does nothing in `linear` mode. |
| `Enter` | When focus is on a step, opens it. Does nothing in `linear` mode. |
