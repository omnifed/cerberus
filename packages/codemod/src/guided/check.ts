/**
 * What's left, as text: `cerberus-codemod check`. An agent starts from it and
 * runs it again after its edits, instead of searching, type-checking and
 * re-running the codemod itself. Short on purpose: every line costs tokens.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { guideSection } from '../guide'
import { readProject } from '../packages'
import { MDX_LOOKS, countOpen, type Session } from './session'
import type { Choice } from './choices'
import { oneLineDiff, sourceDiff } from './snippet'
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

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

const choiceLine = ({ title, sites }: Choice) =>
  `- ${title} (${count(sites.length, 'place')})`

/**
 * The report, whether anything is left for the agent, and how many things are
 * open in all: the number on the last screen of `finish`.
 */
export async function check(
  session: Session,
  options: { types?: TypeError[] | null } = {},
): Promise<{ text: string; left: number; open: number }> {
  const { cwd } = session
  const out: string[] = []
  // A skipped TODO is still in the code, so it's still open
  const skipped = session.skippedSites()
  const sites = [...session.sites(), ...skipped]
  const todos = session.allSites().length
  if (sites.length) {
    out.push(
      `TODOs (${sites.length}${skipped.length ? `, ${skipped.length} skipped in finish` : ''}): fix the code, then delete the comment`,
    )
    for (const site of sites) {
      out.push(
        `- ${site.file}:${site.line} [${site.rule ?? 'no rule'}${site.url ? `, guide ${guideSection(site.url)}` : ''}${skipped.includes(site) ? ', skipped' : ''}]`,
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
  } else {
    out.push(
      todos
        ? `TODOs: none left but the ${todos} of the choices below`
        : 'TODOs: none left',
    )
  }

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

  const crashes = await session.findRoots()
  if (crashes.length) {
    out.push(
      '',
      `Will crash (${crashes.length}): v2 parts with no root around them. Type checks and builds don't find these`,
    )
    for (const spot of crashes) {
      out.push(
        `- ${spot.file}:${spot.line}  ${spot.why}`,
        `    ${lineAt(cwd, spot.file, spot.line)}`,
        `  Rendered without it from: ${spot.from.join(', ')}`,
      )
      const fixed = session.rootFix(spot)
      if (fixed !== null) {
        out.push(
          '  Move it into its root if there is one next to it. Or:',
          ...sourceDiff(cwd, spot.file, fixed).map((line) => `    ${line}`),
        )
      }
    }
  }
  const unsure = session.unsureRoots()
  if (unsure.length) {
    out.push(
      '',
      `Look at these (${unsure.length}): parts whose root the codemod can't see. Leave one that has a root in a parent`,
      ...unsure.map(
        (spot) =>
          `- ${spot.file}:${spot.line}  <${spot.part}> needs <${spot.root}>. ${spot.why}`,
      ),
    )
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
      ...choices.map(choiceLine),
    )
  }
  const skippedChoices = session.skippedChoices()
  if (skippedChoices.length) {
    out.push(
      '',
      `Choices the person skipped (${skippedChoices.length}): still open, leave their TODOs`,
      ...skippedChoices.map(choiceLine),
    )
  }
  const left = sites.length + (errors?.length ?? 0) + crashes.length
  if (!left) {
    const build = readProject(cwd)?.build
    out.push('', `Not checked: your app's build${build ? ` (${build})` : ''}`)
  }
  const open = countOpen({
    todos,
    open: session.openSkipped(),
    types: errors,
    crashes,
  })
  if (open) {
    const parts = [
      ...(todos ? [count(todos, 'TODO')] : []),
      ...(errors?.length ? [count(errors.length, 'type error')] : []),
      ...(crashes.length ? [`${crashes.length} will crash`] : []),
    ]
    out.push('', `Open in all: ${open} (${parts.join(', ')})`)
  }
  return { text: out.join('\n'), left, open }
}
