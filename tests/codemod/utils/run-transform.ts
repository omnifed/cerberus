import type { Edit, Flag, Transform } from '@cerberus-design/codemod'

/** Run one transform on a source string, collecting its flags and edits. */
export function applyTransform(
  transform: Transform,
  source: string,
  file = 'src/file.tsx',
  dependencies: Record<string, string> = {},
) {
  const flags: Flag[] = []
  const edits: Edit[] = []
  const output =
    transform.apply(source, {
      file,
      edit: (line, from, to) =>
        edits.push({ transform: transform.name, file, line, from, to }),
      flag: (line, message, url) =>
        flags.push({ transform: transform.name, file, line, message, url }),
      dependencies: () => dependencies,
    }) ?? source
  return { output, flags, edits }
}
