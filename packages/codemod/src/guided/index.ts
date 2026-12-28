/** The guided migration: fixes, choices, previews and checks. */
export {
  CHOICES_FILE,
  addChoices,
  choiceProblems,
  readChoices,
  writeChoices,
  type Choice,
  type ChoiceOption,
  type ChoiceSite,
} from './choices'
export { addAlias, aliasLooks, styledSystemFolder } from './alias'
export { check } from './check'
export { codemodCommand } from './command'
export { editorCommand, type EditorCommand } from './editor'
export { RULE_CHOICES, applyOption, fixFor, type Fix } from './fixes'
export { findFormatter, formatCommands, type Formatter } from './format'
export { SCENE_HTML, previewPage } from './preview-page'
export {
  SCENES,
  SKETCH_COLS,
  SKETCH_ROWS,
  sceneValues,
  type SceneId,
  type Sketch,
} from './scenes'
export {
  STATE_FILE,
  Session,
  countOpen,
  ruleTitle,
  type State,
  type VerifyResult,
} from './session'
export {
  searchRoots,
  wrapInRoot,
  type RootSearchOptions,
  type RootSpot,
} from './roots'
export {
  ROOT_FAMILIES,
  ROOT_PARTS,
  type RootFamily,
  type RootPart,
} from './root-parts'
export { openSites, withoutTodo, type Site } from './sites'
export { codeAround, fixDiff, siteCode, type CodeLine } from './snippet'
export {
  prepare,
  prepareTasks,
  verify,
  verifyTasks,
  type Prepared,
  type Task,
} from './tasks'
export {
  newErrors,
  parseTsc,
  typeCheck,
  typeHint,
  typeSummary,
  type TypeError as CheckedTypeError,
} from './typecheck'
export { searchBehavior, type Look } from './behavior'
