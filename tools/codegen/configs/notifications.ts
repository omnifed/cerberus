import { toastAnatomy } from '@ark-ui/react/anatomy'
import { defineComponent } from '../manifest'

// Ark's toast anatomy also has `group`, but the Toast namespace has no Group
// part: `Toaster` renders it. `build()` keeps Zag's data attributes
// (`data-scope="toast"`) for the docs spec
const toastParts = toastAnatomy.keys().filter((part) => part !== 'group')

export const notificationsConfig = defineComponent({
  key: 'notifications',
  ark: 'toast',
  // The docs page and v1 exports use the `Notification` name; the recipe kept
  // Ark's `toast` name
  name: 'Notification',
  recipe: 'toast',
  anatomy: { keys: () => toastParts, build: () => toastAnatomy.build() },
  description: `
The Notification component shows toast notifications created with the \`toaster\`.

Render one \`<NotificationCenter>\` (also available as \`Notification.Center\`) near the root of your app and call \`toaster.create()\` to show a notification, or render your own toasts inside Ark's \`Toaster\` with the primitives for full structural control. Create a toaster with other placement, gap or overlap options with \`createToaster\` and pass it to the center.
  `,

  abstractions: [
    {
      name: 'Center',
      file: 'center',
      description:
        'An abstraction that renders every toast of the `toaster` with its icon, title, description, optional action and close trigger; direct part children override that part in every toast',
      types: ['NotificationCenterProps'],
    },
  ],

  // `Context` passes the toast state to a render function
  arkMembers: ['Context'],

  // Cerberus slot of the `toast` recipe, outside Ark's anatomy: the type icon
  elementParts: { icon: 'div' },

  exports: [
    { from: './center', values: ['NotificationCenter'] },
    { from: './toaster', values: ['toaster'] },
    { from: './types', types: ['NotifyOptions', 'NotifyOptionsType'] },
    // v1 names, kept as deprecated aliases: the parts object, Ark's Toaster
    // and the standalone parts (`Heading` is now `Title`)
    {
      from: './aliases',
      values: [
        'NotificationParts',
        'NotificationProvider',
        'NotificationRoot',
        'NotificationHeading',
        'NotificationDescription',
        'NotificationCloseTrigger',
        'NotificationActionTrigger',
      ],
      types: ['NotificationProviderProps', 'NotificationHeadingProps'],
    },
  ],

  // @zag-js/docs keyboard rows only
  a11y: {},
})
