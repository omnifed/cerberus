/**
 * Library build for @cerberus-design/codemod. Usage: bun run build.ts
 *
 * A Node CLI: ESM only, with its runtime dependencies left external.
 */
import { buildLibrary } from '../../scripts/src/build-lib.ts'
import pkg from './package.json' with { type: 'json' }

await buildLibrary({
  root: import.meta.dir,
  externalPackages: [
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ],
  target: 'node',
  formats: ['esm'],
  explicitDeclarationExtensions: true,
})
