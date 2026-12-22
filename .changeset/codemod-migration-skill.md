---
'@cerberus-design/codemod': patch
---

Hand the rest of the v2 migration to an agent. Press `enter` on the summary (or run `npx @cerberus-design/codemod@<version> finish`): the codemod upgrades the packages, with the catalog entries and pnpm settings the install needs, runs `panda codegen`, adds a migration skill and opens Claude Code with "Finish the Cerberus v2 migration" (other agents get the prompt to paste). The agent fixes the TODO comments and type errors, checks the changed behavior, re-runs the codemod until it's clean, and walks you through each choice that's left with a before and after sketch. The summary leads with this and lists only what needs you (`m` shows the steps by hand). `s`, `--skill` or the `skill` command add only the skill. The report has a new `agent` next step, and `done` on the steps `finish` did.
