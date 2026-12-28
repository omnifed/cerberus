import { version as currentVersion } from '../../packages/data-grid/package.json'

export const version = currentVersion

// Order matters. Every @cerberus-design/* package, each with its own
// npm-publish-<name> job in .github/workflows/release.yml
// (tests/scripts/release.test.ts checks both).
export const npmPackages = ['react', 'signals', 'data-grid', 'codemod']

// Order matters. Each has its own jsr-publish-* job in release.yml, which the
// same test checks.
export const jsrPackages = [
  'figma',
  'tokens',
  'preset-acheron-theme',
  'preset-cerberus-theme',
  'preset-elysium-theme',
  'preset-oceanus-theme',
  'panda-preset',
]
