/**
 * Library build for @cerberus-design/react. Usage: bun run build.ts
 *
 * An output module gets `'use client'` only when its source starts with it.
 */
import { buildLibrary } from '../../scripts/src/build-lib.ts'
import pkg from './package.json' with { type: 'json' }

await buildLibrary({
  root: import.meta.dir,
  externalPackages: [
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
  ],
  preserve: ['panda'],
})
