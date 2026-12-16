/**
 * The interactive terminal UI. Exported for tests and tools that capture
 * frames; the CLI starts it on its own.
 * @module
 */
export {
  ANSI16,
  colorCode,
  detectColorDepth,
  hexToRgb,
  mix,
  rgbToHex,
  toAnsi16,
  toAnsi256,
  type ColorDepth,
  type Rgb,
} from './color'
export {
  fit,
  lineWidth,
  plain,
  row,
  seg,
  space,
  toAnsi,
  truncateLine,
  truncateStart,
  withBackground,
  type Cell,
  type Line,
  type Seg,
  type Style,
} from './line'
export { clamp, easeInOut, easeOut, easeOutBack, gauss, rng } from './math'
export { buildFacets, type Facet, type Point } from './art/rig'
export { DOT, renderLogo, type ArtCell, type LogoOptions } from './art/dots'
export { WORDMARK } from './art/wordmark'
export {
  COMPACT_ROWS,
  LOGO_COLS,
  SPLASH_ROWS,
  T as SPLASH_TIMELINE,
  makeSnarls,
  snarlAt,
  splashFrame,
  type SplashOptions,
} from './art/splash'
