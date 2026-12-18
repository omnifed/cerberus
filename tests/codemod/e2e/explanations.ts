/**
 * Why a type error may stay in the migrated `v1.9.0` examples. Every other
 * error fails the end-to-end test: in a file the codemod changed, it is a
 * codemod bug or a gap in the migration guide.
 *
 * **A flagged file is excluded only when its flags explain its errors.** The
 * test doesn't drop a file because it has a TODO: it drops each error that
 * one of the file's own flags accounts for, by the rules below, and a file
 * counts as excluded when none of its errors are left. A flag that explains
 * nothing (`Accordion.ItemGroup` without `value`, say) excludes nothing, and
 * an error the flag doesn't cover (a `<Dialog size>` next to a flagged
 * `Text as`) still fails.
 */
import type { Flag } from '@cerberus-design/codemod'
import type { TypeError } from './harness'

export interface FlagExplanation {
  /** The start of the flag's message. */
  flag: string
  /** Why the flagged code can't compile until a person rewrites it. */
  why: string
  explains(error: TypeError, flag: Flag): boolean
}

const near = (error: TypeError, flag: Flag, lines = 0) =>
  error.line >= flag.line && error.line <= flag.line + lines

/**
 * A prop error on `<Tag>`: TS2769 ("No overload matches this call") since
 * `<Tag>` has an overload per kind of tag, with the prop in the message.
 */
const isTagPropError = (error: TypeError) =>
  error.code === 'TS2322' || error.code === 'TS2769'

export const FLAG_EXPLANATIONS: FlagExplanation[] = [
  {
    flag: "Panda v2 doesn't write styled-system/specs/",
    why: 'The v1 spec file is gone, so the import fails and every callback over its data has an implicit any',
    explains: (error, flag) =>
      (error.code === 'TS2307' &&
        near(error, flag) &&
        error.message.includes('styled-system/specs/')) ||
      error.code === 'TS7006',
  },
  {
    flag: 'MenuTrigger was <Menu.Trigger asChild> in v1',
    why: 'A use that is not a JSX element keeps the v1 import, which v2 no longer exports',
    // The error is on the import the flagged use keeps, not at the use
    explains: (error) =>
      error.code === 'TS2305' && error.message.includes("'MenuTrigger'"),
  },
  ...[
    'v1 Table.Root rendered this child inside its table',
    'v1 Table.Root is Table in v2',
  ].map((flag) => ({
    flag,
    why: 'Table.Root is left in place, and v2 Table.Root takes no caption: a person moves the table to <Table caption>',
    // The error is on the attribute, which can sit on the next line
    explains: (error: TypeError, found: Flag) =>
      error.code === 'TS2322' &&
      near(error, found, 2) &&
      error.message.includes('caption'),
  })),
  {
    flag: 'Closable tags take palette action, secondaryAction or danger',
    why: 'The palette is one closable tags no longer have',
    explains: (error, flag) => isTagPropError(error) && near(error, flag),
  },
  {
    flag: "Tag palette isn't a literal",
    why: 'The palette of a closable tag could be one closable tags no longer have',
    explains: (error, flag) =>
      isTagPropError(error) &&
      near(error, flag) &&
      error.message.includes('palette'),
  },
  {
    flag: 'Gradient tags take only usage="outlined"',
    why: 'The usage could be filled, which gradient tags no longer take',
    explains: (error, flag) =>
      isTagPropError(error) &&
      near(error, flag) &&
      error.message.includes("'usage'"),
  },
]

/** An error the guide documents and the codemod leaves to `tsc` (guide §5). */
export interface KnownError {
  file: string
  code: string
  /** Text the error's message contains. */
  includes: string
  /** How many such errors the file has. */
  count: number
  /** The bullet in the guide's "Stricter types" list. */
  row:
    | 'responsive variants'
    | 'DialogProps'
    | 'RadioProps'
    | 'TagProps'
    | 'Popover'
}

const responsive = (
  file: string,
  count: number,
  // `<Tag>` has an overload per kind of tag, so its errors are TS2769
  code = 'TS2322',
): KnownError => ({
  file: `examples/components/${file}`,
  code,
  includes: 'ConditionalValue',
  count,
  row: 'responsive variants',
})

/**
 * The guide's "Stricter types" rows, one entry per file, so a new error
 * fails the test. Each entry must match: a stale one fails too.
 */
export const KNOWN_ERRORS: KnownError[] = [
  responsive('slider/disabled.demo.tsx', 1),
  responsive('slider/palette.demo.tsx', 1),
  responsive('slider/sizes.demo.tsx', 1),
  responsive('slider/usage.demo.tsx', 1),
  responsive('table/decoration.demo.tsx', 2),
  responsive('table/size.demo.tsx', 3),
  responsive('tag/usage.demo.tsx', 2, 'TS2769'),
  {
    // `{palette}` as a child: the overload error names ConditionalValue
    file: 'examples/components/tag/palette.demo.tsx',
    code: 'TS2769',
    includes: 'ReactNode',
    count: 1,
    row: 'responsive variants',
  },
  {
    // `{gradient}` as a child: `TagProps['gradient']` includes the Panda
    // `gradient` style prop's ConditionalValue
    file: 'examples/components/tag/gradient.demo.tsx',
    code: 'TS2769',
    includes: 'ReactNode',
    count: 1,
    row: 'responsive variants',
  },
  {
    // `<MyDialog open onOpenChange>`, typed with the content's DialogProps
    file: 'examples/components/dialog/menu.demo.tsx',
    code: 'TS2322',
    includes: '& DialogProps',
    count: 1,
    row: 'DialogProps',
  },
  {
    // …then spread on `Dialog.Root`
    file: 'examples/components/dialog/menu.demo.tsx',
    code: 'TS2322',
    includes: "is not assignable to type 'DialogRootProps'",
    count: 1,
    row: 'DialogProps',
  },
  {
    file: 'examples/components/dialog/sizes.demo.tsx',
    code: 'TS2339',
    includes: "Property 'size' does not exist on type 'DialogProps'",
    count: 3,
    row: 'DialogProps',
  },
  {
    file: 'examples/components/dialog/sizes.demo.tsx',
    code: 'TS2322',
    includes: 'DialogProps',
    count: 1,
    row: 'DialogProps',
  },
  {
    file: 'examples/components/radio/custom.demo.tsx',
    code: 'TS2741',
    includes: "Property 'value' is missing",
    count: 1,
    row: 'RadioProps',
  },
  {
    file: 'examples/components/radio/orientation.demo.tsx',
    code: 'TS2339',
    includes: "Property 'orientation' does not exist on type 'RadioProps'",
    count: 1,
    row: 'RadioProps',
  },
  {
    file: 'examples/components/tag/data.ts',
    code: 'TS2339',
    includes: "Property 'shape' does not exist on type 'TagProps'",
    count: 2,
    row: 'TagProps',
  },
  {
    // A misspelled `lazyMounted` that v1's loose types accepted
    file: 'examples/components/popover/lazy.demo.tsx',
    code: 'TS2322',
    includes: 'lazyMounted',
    count: 1,
    row: 'Popover',
  },
  {
    // `size: string`
    file: 'examples/components/popover/sizes.demo.tsx',
    code: 'TS2322',
    includes: "Type 'string' is not assignable",
    count: 1,
    row: 'Popover',
  },
]

export interface Triage {
  /** Errors a flag in the same file explains, with the flag. */
  flagged: { error: TypeError; flag: Flag; why: string }[]
  /** Errors a guide row explains. */
  known: { error: TypeError; entry: KnownError }[]
  /** Everything else: codemod bugs or guide gaps. */
  unexplained: TypeError[]
  /** Known-error entries that matched a different number of errors. */
  stale: { entry: KnownError; matched: number }[]
  /** Files whose every error a flag explains. */
  excluded: string[]
}

export function triage(errors: TypeError[], flags: Flag[]): Triage {
  const result: Triage = {
    flagged: [],
    known: [],
    unexplained: [],
    stale: [],
    excluded: [],
  }
  const matched = new Map<KnownError, number>()
  const byFile = new Map<string, TypeError[]>()
  for (const error of errors) {
    const list = byFile.get(error.file) ?? []
    list.push(error)
    byFile.set(error.file, list)
  }
  for (const [file, fileErrors] of byFile) {
    const fileFlags = flags.filter((f) => f.file === file)
    let allFlagged = true
    for (const error of fileErrors) {
      const hit = fileFlags
        .map((flag) => ({
          flag,
          rule: FLAG_EXPLANATIONS.find((r) => flag.message.startsWith(r.flag)),
        }))
        .find(({ flag, rule }) => rule?.explains(error, flag))
      if (hit) {
        result.flagged.push({ error, flag: hit.flag, why: hit.rule!.why })
        continue
      }
      allFlagged = false
      const entry = KNOWN_ERRORS.find(
        (e) =>
          e.file === file &&
          e.code === error.code &&
          error.message.includes(e.includes),
      )
      if (entry) {
        result.known.push({ error, entry })
        matched.set(entry, (matched.get(entry) ?? 0) + 1)
      } else {
        result.unexplained.push(error)
      }
    }
    if (allFlagged) result.excluded.push(file)
  }
  for (const entry of KNOWN_ERRORS) {
    const count = matched.get(entry) ?? 0
    if (count !== entry.count) result.stale.push({ entry, matched: count })
  }
  result.excluded.sort()
  return result
}
