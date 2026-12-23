import { stepsAnatomy } from '@ark-ui/react/anatomy'
import { defineComponent } from '../manifest'

export const stepsConfig = defineComponent({
  key: 'steps',
  anatomy: stepsAnatomy,
  elementParts: { title: 'span', description: 'span' },
  description: `
The Steps component guides people through a task that has an order, such as a checkout, a setup wizard or a how-to guide. It shows every step, which ones are done, and the content of the current one.

Use \`Steps.ItemGroup\` for a numbered step that turns into a check when it's done, or compose the primitives for full structural control. It supports a vertical orientation, different palettes, and a \`linear\` mode where people can only move with the previous and next triggers. Set \`count\` to the number of steps.
  `,
  example: `
<Steps count={2}>
  <Steps.List>
    <Steps.ItemGroup index={0}>Account</Steps.ItemGroup>
    <Steps.ItemGroup index={1}>Billing</Steps.ItemGroup>
  </Steps.List>
  <Steps.Content index={0}>Create your account</Steps.Content>
  <Steps.Content index={1}>Add a payment method</Steps.Content>
  <Steps.CompletedContent>You're all set</Steps.CompletedContent>
</Steps>
`,

  abstractions: [
    {
      name: 'ItemGroup',
      file: 'item-group',
      description:
        'An abstraction that renders one step in the list: its trigger, number or check, title, description and the line to the next step.',
      types: ['StepsItemGroupProps'],
    },
  ],

  arkMembers: ['CompletedContent', 'RootProvider', 'Context', 'ItemContext'],
  memberSlots: { CompletedContent: 'content' },

  parts: {
    root: {
      description:
        'The container. Holds the current step and provides the recipe variants to every part.',
    },
    list: { description: 'The list of steps.' },
    item: { description: 'One step in the list. Needs the `index`.' },
    trigger: { description: 'The button that opens the step.' },
    title: { description: "The step's name, inside the trigger." },
    description: {
      description: 'A short line under the title, inside the trigger.',
    },
    indicator: { description: 'The marker that shows the number or a check.' },
    separator: { description: 'The line to the next step.' },
    content: {
      description: "A step's panel. Only the current step's panel shows.",
    },
    CompletedContent: {
      description: 'The panel that shows after the last step is done.',
    },
    nextTrigger: { description: 'A button that moves to the next step.' },
    prevTrigger: { description: 'A button that moves to the previous step.' },
    progress: { description: 'A progress bar of how many steps are done.' },
  },

  a11y: {
    pattern: 'Tabs',
    apgUrl: 'https://www.w3.org/WAI/ARIA/apg/patterns/tabs/',
    keyboard: [
      {
        key: 'Tab',
        description:
          'Moves focus through the steps, then into the current panel. In `linear` mode only the current step takes focus.',
      },
      {
        key: 'Space',
        description:
          'When focus is on a step, opens it. Does nothing in `linear` mode.',
      },
      {
        key: 'Enter',
        description:
          'When focus is on a step, opens it. Does nothing in `linear` mode.',
      },
    ],
  },
})
