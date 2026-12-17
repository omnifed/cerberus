/**
 * `@resvg/resvg-js`, loaded from a folder outside the workspace so it never
 * becomes a dependency of the repo or the codemod package. Point
 * `CODEMOD_ART_DEPS` at a folder where it is installed (see the README).
 */
import { createRequire } from 'node:module'
import path from 'node:path'

export interface ResvgOptions {
  background?: string
  fitTo?: { mode: 'width'; value: number } | { mode: 'zoom'; value: number }
  font?: {
    fontFiles?: string[]
    loadSystemFonts?: boolean
    defaultFontFamily?: string
    monospaceFamily?: string
  }
}

interface Rendered {
  width: number
  height: number
  pixels: Uint8Array
  asPng(): Uint8Array
}

export type Resvg = new (
  svg: string,
  options?: ResvgOptions,
) => {
  render(): Rendered
}

export function loadResvg(): Resvg {
  const dir = process.env.CODEMOD_ART_DEPS
  if (!dir) {
    throw new Error(
      'Set CODEMOD_ART_DEPS to a folder with @resvg/resvg-js installed: see scripts/src/codemod-art/README.md',
    )
  }
  const require = createRequire(path.join(path.resolve(dir), 'package.json'))
  return (require('@resvg/resvg-js') as { Resvg: Resvg }).Resvg
}
