---
'@cerberus-design/react': minor
'@cerberus/panda-preset': patch
---

Move Notifications to the v2 component API. The parts are now one
`Notification` object (`Notification.Root`, `.Icon`, `.Title`, `.Description`,
`.ActionTrigger`, `.CloseTrigger`, `.Context`, `.Center`) built on
`createSlotRecipeContext`, so they take style props, `css` and `unstyled`.
`NotificationCenter` takes `unstyled`, which removes the `toast` recipe styles
from every toast, and direct `Notification` part children, whose props are
applied to that part in every toast.

The v1 names `NotificationParts`, `NotificationProvider`, `NotificationRoot`,
`NotificationHeading` (now `Notification.Title`), `NotificationDescription`,
`NotificationCloseTrigger` and `NotificationActionTrigger` still work, but are
deprecated. The `toast` recipe's `jsx` list includes the new names.
