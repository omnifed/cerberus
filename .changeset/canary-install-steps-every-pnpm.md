---
'@cerberus-design/codemod': patch
---

The install step works as printed on every package manager. On pnpm it adds `allowBuilds` for `@parcel/watcher` (Panda v2 depends on it, and pnpm 11+ fails the install until it's allowed), and a canary names JSR packages as `npm:@jsr/cerberus__…`, since pnpm 10 ignores `minimumReleaseAgeExclude` for `jsr:` specs. The entries to add now print before the command, and a run with no edits on a project already on v2 leaves out the install and path alias steps.
