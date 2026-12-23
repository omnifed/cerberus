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
  mixSrgb,
  rgbToHex,
  toAnsi16,
  toAnsi256,
  type ColorDepth,
  type Rgb,
} from './color'
export {
  fit,
  fitHeight,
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
export { Canvas, type Glow, type Light } from './art/canvas'
export { DOT, renderLogo, type ArtCell, type LogoOptions } from './art/dots'
export { FERRY_ROWS, ferryRows } from './art/ferry'
export { WORDMARK } from './art/wordmark'
export { numeral } from './art/numerals'
export {
  U as SCENE_TIMELINE,
  fireLine,
  underworldFrame,
} from './art/underworld'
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
export {
  App,
  AUTO_RUN_AT,
  realTiming,
  type AppProps,
  type Outcome,
  type Timing,
} from './app'
export { runTui, type Terminal, type TuiEnvironment } from './start'
export {
  clipboardCommands,
  createSystem,
  openCommand,
  type System,
} from './system'
export type * from './model'
export {
  COMPACT_SPLASH_ROWS,
  FULL_SPLASH_ROWS,
  NUDGE_MS,
  UI_AT,
  selectFrame,
  selectedEdits,
  splashKind,
  type SplashKind,
} from './screens/select'
export {
  HANDOFF_MS,
  barEnd,
  barMinMs,
  barValue,
  feedAt,
  runEnd,
  runFrame,
} from './screens/run'
export {
  NOTICE_MS,
  decisionGroups,
  stepCommands,
  summaryFrame,
  type DecisionGroup,
} from './screens/summary'
export { clampScroll, diffFrame, diffPageSize } from './screens/diff'
export {
  SHADES,
  SPIN,
  blank,
  clean,
  dotBar,
  dotRule,
  header,
  indent,
  keys,
  pageOf,
  panel,
  plural,
  reveal,
  shownPaths,
  spinner,
  t as TOKENS,
  type HeaderInfo,
  type KeyHint,
  type Page,
  type PanelOptions,
  type PanelRow,
} from './widgets'
export { SCENES, SKETCH_COLS, SKETCH_ROWS } from '../guided/scenes'
export { pathFrame } from './guided/path-screen'
export {
  behaviorFrame,
  cardFrame,
  choiceFrame,
  doneFrame,
  doneTitle,
  tasksFrame,
} from './guided/screens'
export { celebrationFrame } from './guided/celebration'
export { progressOf, waitingFrame } from './guided/waiting'
export { runGuided, type GuidedOptions } from './guided/start'
export { celebrates } from './guided/model'
export type * from './guided/model'
