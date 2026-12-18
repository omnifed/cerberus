import {
  cerberusDependencies,
  type Edit,
  type Flag,
  type PandaConfig,
  type Transform,
} from '@cerberus-design/codemod'
import { DEFAULT_PANDA } from './fixtures'

/**
 * Call one transform's `apply` on a source string, collecting its flags and
 * edits as it records them: no TODO comments, lines in the source given. The
 * fixtures use `transformSource`, which does what the CLI does.
 */
export function applyTransform(
  transform: Transform,
  source: string,
  file = 'src/file.tsx',
  dependencies: Record<string, string> = {},
  panda: PandaConfig | null = { file: 'panda.config.ts', ...DEFAULT_PANDA },
) {
  const flags: Flag[] = []
  const edits: Edit[] = []
  const output =
    transform.apply(source, {
      file,
      edit: (line, from, to) =>
        edits.push({ transform: transform.name, file, line, from, to }),
      flag: (line, rule, message, url) =>
        flags.push({
          transform: transform.name,
          rule,
          file,
          line,
          message,
          url,
          comment: null,
        }),
      dependencies: () => dependencies,
      cerberus: () => cerberusDependencies(dependencies),
      panda: () => panda,
    }) ?? source
  return { output, flags, edits }
}
