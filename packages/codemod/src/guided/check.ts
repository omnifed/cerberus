/**
 * What's left, as text: `cerberus-codemod check`. An agent starts from it and
 * runs it again after its edits, instead of searching, type-checking and
 * re-running the codemod itself. Short on purpose: every line costs tokens.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { guideSection } from '../guide'
import { MDX_LOOKS, type Session } from './session'
import { oneLineDiff } from './snippet'
import { typeHint, typeSummary, type TypeError } from './typecheck'

/** The most type errors listed with their code: the rest are counted. */
const MAX_ERRORS = 60

const lineAt = (cwd: string, file: string, line: number) => {
  try {
    return (
      readFileSync(path.resolve(cwd, file), 'utf8')
        .split('\n')
        [line - 1]?.trim()
        .slice(0, 160) ?? ''
    )
  } catch {
    return ''
  }
}

/** The report, and whether anything is left for the agent. */
export async function check(
  session: Session,
  options: { types?: TypeError[] | null } = {},
): Promise<{ text: string; left: number }> {
  const { cwd } = session
  const out: string[] = []
  const sites = session.sites()
  if (sites.length) {
    out.push(`TODOs (${sites.length}): fix the code, then delete the comment`)
    for (const site of sites) {
      out.push(
        `- ${site.file}:${site.line} [${site.rule ?? 'no rule'}${site.url ? `, guide ${guideSection(site.url)}` : ''}]`,
        `  ${site.message}`,
      )
      const fix = session.suggestion(site)
      if (fix) {
        out.push(
          `  Suggested${fix.check ? ` (${fix.check})` : ''}: ${fix.what}`,
          ...oneLineDiff(cwd, site, fix.source).map((line) => `    ${line}`),
        )
      } else out.push(`    ${lineAt(cwd, site.file, site.line)}`)
    }
  } else out.push('TODOs: none left')

  let errors = options.types
  let why = ''
  if (errors === undefined) {
    const result = await session.typeErrors()
    errors = 'errors' in result ? result.errors : null
    if ('unavailable' in result) why = result.unavailable
  }
  out.push('')
  if (!errors) out.push(`Type errors: couldn't check (${why || 'see above'})`)
  else if (!errors.length) out.push('Type errors: none that v1 didn’t have')
  else {
    out.push(
      `Type errors (${errors.length}${session.state.baseline ? ', without the ones v1 had' : ', v1’s own included: its types weren’t recorded'})`,
    )
    // Grouped by message: one cause often shows in many files
    const groups = new Map<string, TypeError[]>()
    for (const error of errors.slice(0, MAX_ERRORS)) {
      const key = `${error.code} ${typeSummary(error).slice(0, 300)}`
      groups.set(key, [...(groups.get(key) ?? []), error])
    }
    for (const [key, list] of groups) {
      out.push(`- ${key}`)
      const hint = typeHint(list[0])
      if (hint) out.push(`  Hint: ${hint}`)
      for (const error of list) {
        out.push(
          `    ${error.file}:${error.line}  ${lineAt(cwd, error.file, error.line)}`,
        )
      }
    }
    if (errors.length > MAX_ERRORS) {
      out.push(
        `  and ${errors.length - MAX_ERRORS} more: fix these, then check again`,
      )
    }
  }

  const mdx = session.state.looks.filter((look) => look.title === MDX_LOOKS)
  if (mdx.length) {
    out.push(
      '',
      `MDX to migrate by hand (${mdx.length}), with the renames in the guide's §5`,
      ...mdx.map((look) => `- ${look.file}`),
    )
  }

  const choices = session.openChoices()
  if (choices.length) {
    out.push(
      '',
      `Choices the codemod asks the person after you (${choices.length}): leave their TODOs`,
      ...choices.map(
        (choice) =>
          `- ${choice.title} (${choice.sites.length} ${choice.sites.length === 1 ? 'place' : 'places'})`,
      ),
    )
  }
  return { text: out.join('\n'), left: sites.length + (errors?.length ?? 0) }
}
