---
'@cerberus-design/codemod': patch
---

A canary codemod (`npx @cerberus-design/codemod@next`) now prints an install step that installs the canary. It pins every Cerberus package, in npm and JSR specs and in catalog entries, to the codemod's own version, since a prerelease never matches `^2`. Panda stays at `^2`. With pnpm, the step also lists the `minimumReleaseAgeExclude` entries (`'@cerberus-design/*'`, `'@jsr/cerberus__*'`) for `pnpm-workspace.yaml`, because pnpm holds back packages published in the last day. A stable codemod prints the same step as before.
