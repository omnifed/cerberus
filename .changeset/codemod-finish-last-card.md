---
'@cerberus-design/codemod': patch
---

Fix `finish` by hand crashing after the last type error is skipped or fixed. A screen now shows that the codemod is looking for parts that will crash.

- **Skipping:** a resumed `finish` doesn't ask again about type errors and crashing parts you skipped, and undo brings them back.
- **Undo:** it goes back to the stage where the step was made, also from the last screen.
- **Checking again:** a save during a type check is checked too. When types can't be checked, the card stays and says why, instead of counting the errors as fixed.
- **`check`:** it lists skipped TODOs and choices as open, and counts the same open items as the last screen of `finish`.
