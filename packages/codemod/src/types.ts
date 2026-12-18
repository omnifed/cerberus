import type { Dependency } from './packages'
import type { PandaConfig } from './panda-config'
import type { RuleId } from './rules'

/** A spot a transform left for a person to decide. */
export interface Flag {
  /** The transform that raised it, e.g. `v2/imports`. */
  transform: string
  /**
   * What kind of flag it is (`menu-trigger-value`): a stable kebab-case id
   * from `RULES`, also written at the end of its TODO comment. `unknown` for
   * a TODO comment from a codemod older than rule ids that no transform
   * raised again.
   */
  rule: string
  /** The file, relative to the working directory. */
  file: string
  /**
   * 1-based line of the flagged code in the file the run writes, right under
   * its TODO comment. A second run reports the same line.
   */
  line: number
  message: string
  /** The migration guide section that explains it. */
  url: string
  /**
   * The TODO comment written above the line, so it can be found and removed
   * once handled. `null` for a file type without comments.
   */
  comment: string | null
}

/** One rewrite, for the run's live feed and the report. */
export interface Edit {
  transform: string
  file: string
  /** 1-based line in the file as it was before the run. */
  line: number
  from: string
  to: string
}

/** What a transform gets besides the source. */
export interface TransformContext {
  /** The file's path, relative to the working directory. */
  file: string
  /**
   * Record a rewrite. `line` is 1-based, in the source the transform got. The
   * run maps it back to the file as it was before the run.
   */
  edit(line: number, from: string, to: string): void
  /**
   * Leave a spot for a person, with the guide section that explains it.
   * `line` is 1-based, in the source the transform got. `rule` names the
   * kind of flag (see `RULES`). The run writes a TODO comment above it.
   */
  flag(line: number, rule: RuleId, message: string, url: string): void
  /**
   * The dependencies of the nearest `package.json` (all dependency fields
   * merged), or an empty object.
   */
  dependencies(): Record<string, string>
  /**
   * The Cerberus packages of the nearest `package.json`, resolved through
   * package-manager catalogs and `node_modules`: their installed names and
   * major versions.
   */
  cerberus(): Dependency[]
  /**
   * The Panda config that generates the `styled-system` a specifier points at
   * (`styled-system/jsx`, `../styled-system/css/index.mjs`), as this run
   * leaves it, or `null` when none was found. Without a specifier, the
   * config for the file's own folder.
   */
  panda(specifier?: string): PandaConfig | null
}

export interface Transform {
  /** The CLI name: `v2/imports`. */
  name: string
  /** A short title for output: `Imports`. */
  title: string
  description: string
  /** A few words for the interactive checklist. Falls back to `description`. */
  summary?: string
  /**
   * The migration guide sections (anchors) its flags link to. A TODO comment
   * found in a file is reported under the first transform in the run that
   * owns its section.
   */
  sections?: string[]
  /** Whether this transform reads files with this path. */
  accepts(file: string): boolean
  /** Returns the new source, or `undefined` when nothing changed. */
  apply(source: string, context: TransformContext): string | undefined
}
