---
'@cerberus/panda-preset': patch
---

Only position the DatePicker `input` slot absolutely when it sits inside
`DatePicker.Control`. A bare `DatePicker.Input` (for example, a v1
`DatePickerInput` renamed to `DatePicker.Input` instead of
`DatePicker.InputGroup`) used to stretch over its nearest positioned ancestor
and blank the page. It now stays in the normal flow.
