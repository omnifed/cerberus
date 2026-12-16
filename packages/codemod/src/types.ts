/** A spot a transform left for a person to decide. */
export interface Flag {
  /** The transform that raised it, e.g. `v2/imports`. */
  transform: string
  /** The file, relative to the working directory. */
  file: string
  /** 1-based line in the file as it was before the run. */
  line: number
  message: string
  /** The migration guide section that explains it. */
  url: string
}

/** One rewrite, for the run's live feed and the report. */
export interface Edit {
  transform: string
  file: string
  line: number
  from: string
  to: string
}

/** What a transform gets besides the source. */
export interface TransformContext {
  /** The file's path, relative to the working directory. */
  file: string
  /** Record a rewrite. `line` is 1-based, in the original source. */
  edit(line: number, from: string, to: string): void
  /** Leave a spot for a person, with the guide section that explains it. */
  flag(line: number, message: string, url: string): void
  /**
   * The dependencies of the nearest `package.json` (all dependency fields
   * merged), or an empty object.
   */
  dependencies(): Record<string, string>
}

export interface Transform {
  /** The CLI name: `v2/imports`. */
  name: string
  /** A short title for output: `Imports`. */
  title: string
  description: string
  /** Whether this transform reads files with this path. */
  accepts(file: string): boolean
  /** Returns the new source, or `undefined` when nothing changed. */
  apply(source: string, context: TransformContext): string | undefined
}
