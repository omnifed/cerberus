/** The command that runs this very codemod again, for prompts and the skill. */
import { packageVersion } from '../version'

/**
 * `npx @cerberus-design/codemod@2.1.0`, or the runtime and script when it
 * runs from a checkout or a folder npm doesn't know: an agent then runs the
 * same code, not the published one.
 */
export function codemodCommand(
  version: string = packageVersion(),
  argv: readonly string[] = process.argv,
): string {
  const script = argv[1] ?? ''
  const local =
    /[\\/]packages[\\/]codemod[\\/](?:src|dist)[\\/]bin\.(?:ts|js)$/.test(
      script,
    ) && !/[\\/]node_modules[\\/]/.test(script)
  if (!local) return `npx @cerberus-design/codemod@${version}`
  const quote = (text: string) =>
    /^[\w@%+=:,./-]+$/.test(text) ? text : `'${text.replaceAll("'", `'\\''`)}'`
  return `${quote(argv[0])} ${quote(script)}`
}
