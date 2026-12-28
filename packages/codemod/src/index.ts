/**
 * Codemods that move a Cerberus v1 app to v2.
 * @module
 */
export type { Edit, Flag, Transform, TransformContext } from './types'
export {
  RULES,
  RULE_ID,
  UNKNOWN_RULE,
  type RuleAgent,
  type RuleId,
  type RuleInfo,
} from './rules'
export {
  AGENT_DIRS,
  AGENT_IDS,
  AGENT_PROMPT,
  SKILL_NAME,
  COMMAND_PLACEHOLDER,
  VERSION_PLACEHOLDER,
  defaultAgents,
  parseAgents,
  projectRoot,
  skillPlaces,
  skillSource,
  writeSkill,
  type AgentId,
  type SkillWrite,
} from './skill'
export {
  handoff,
  personItems,
  plainText,
  ruleAgent,
  type AskGroup,
  type Handoff,
  type PersonItem,
} from './handoff'
export {
  PANDA_CONFIG_FILES,
  pandaConfigReader,
  readPandaSettings,
  searchStart,
  type PandaConfig,
  type PandaSettings,
} from './panda-config'
export { GUIDE_SUBSECTIONS, GUIDE_URL, guide, guideSection } from './guide'
export {
  cerberusMdx,
  main,
  packageVersion,
  usePlainOutput,
  type CliEnvironment,
} from './cli'
export { targetVersion } from './version'
export { lineWriter, type WritableLike } from './output/stream'
export {
  CERBERUS_PACKAGES,
  cerberusPackage,
  importsCerberus,
  type CerberusPackage,
} from './preflight'
export {
  cerberusDependencies,
  cerberusId,
  cerberusMajorOf,
  designSystemName,
  detectPackageManager,
  findCatalogs,
  installedPackage,
  parseSpec,
  parseYamlCatalogs,
  readProject,
  resolveDependencies,
  resolveDependency,
  type Catalogs,
  type CerberusId,
  type Dependency,
  type PackageManager,
  type Project,
} from './packages'
export { parseCliArgs, usage, type CliOptions, type ParsedArgs } from './args'
export {
  SKIPPED_DIRECTORIES,
  discoverFiles,
  discoverMdxFiles,
  findGitRoot,
  isSourceFile,
} from './discover'
export {
  gitHead,
  gitStatus,
  porcelainPath,
  type GitHead,
  type GitStatus,
} from './git'
export {
  runTransforms,
  runTransformsAsync,
  transformSource,
  transformSteps,
  stagedPath,
  writeChanges,
  type AsyncRunOptions,
  type FileError,
  type FileResult,
  type RunOptions,
  type RunProgress,
  type RunResult,
  type SourceError,
  type SourceOptions,
  type SourceResult,
  type TransformCount,
  type WriteFs,
} from './run'
export {
  TODO_TAG,
  diffLineMap,
  findTodos,
  type FoundTodo,
  fileCommentSyntax,
  insertTodos,
  oneLine,
  todoComment,
  todoText,
  type CommentSyntax,
  type LineMap,
  type TodoRequest,
  type TodoResult,
} from './todo'
export {
  DEFAULT_REPORT,
  REPORT_VERSION,
  buildReport,
  writeReport,
  type CodemodReport,
  type ReportFile,
} from './report'
export {
  ALIAS_SNIPPET,
  AGENT_DOCS,
  ALLOW_BUILDS_SNIPPET,
  INSTALL_COMMAND,
  RELEASE_AGE_SNIPPET,
  cerberusRange,
  installCommand,
  installStep,
  isPrerelease,
  nextSteps,
  onV2,
  upgradeSpec,
  rewrittenPaths,
  skillCommand,
  finishCommand,
  installChanges,
  installCommands,
  codegenCommand,
  type NextStep,
} from './next-steps'
export { formatDiff, formatSummary } from './output/plain'
export { TRANSFORMS, TRANSFORM_GROUPS } from './transforms/index'
export {
  CERBERUS_SOURCE,
  isCerberusSource,
  rewriteCerberusImports,
  type ImportRewrite,
} from './transforms/cerberus-imports'
export {
  STYLED_SYSTEM_FOLDERS,
  uncoveredFolders,
} from './transforms/v2/bundler-alias'
export { config, designSystemFor } from './transforms/v2/config'
export { imports } from './transforms/v2/imports'
export { V1_OBJECTS } from './transforms/v2/v1-objects'
export {
  SLOT_FAMILIES,
  type SlotFamily,
  type SlotVariant,
} from './transforms/v2/slot-variants'
export { props } from './transforms/v2/props'
export {
  CONDITION_RENAMES,
  FONT_VARIABLES,
  styledName,
  styling,
} from './transforms/v2/styling'
export {
  DEEP_PATH_MOVES,
  DEEP_PATH_RENAMES,
  MEMBER_RENAMES,
  PROP_MEMBER_RENAMES,
  RENAME_TABLE,
  type FlagTarget,
  type Target,
} from './transforms/v2/rename-table'
export {
  answersPrompt,
  finish,
  handoffPrompt,
  type FinishOptions,
} from './finish'
export {
  planFinish,
  agentCommand,
  markDone,
  INSTALL_LOG,
  type FinishPlan,
  type InstallOutcome,
  type Runner,
  type Launcher,
} from './upgrade'
export {
  setYamlCatalogs,
  mergeYamlMap,
  mergeYamlList,
  setJsonCatalogs,
} from './settings-file'
export * from './guided/index'
