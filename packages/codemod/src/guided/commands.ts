/** The `choices` commands without a screen: for agents and plain terminals. */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { addChoices } from './choices'
import { codemodCommand } from './command'
import type { Session } from './session'

interface Output {
  stdout: (text: string) => void
  stderr: (text: string) => void
}

/** `choices add <file>`: checks the choices and adds them to the file. */
export function addChoicesCommand(
  cwd: string,
  file: string,
  { stdout, stderr }: Output,
): number {
  let json: string
  try {
    json = readFileSync(file === '-' ? 0 : path.resolve(cwd, file), 'utf8')
  } catch (error) {
    stderr((error as Error).message)
    return 1
  }
  const result = addChoices(cwd, json)
  if ('problems' in result) {
    stderr(
      [
        'Nothing added. Fix these and add them again:',
        ...result.problems.map((p) => `- ${p}`),
      ].join('\n'),
    )
    return 1
  }
  stdout(
    `Added ${result.added}: ${result.total} in the file. The codemod asks the person when you're done.`,
  )
  return 0
}

/** The open choices as text, with how to answer them. */
export function listChoices(
  session: Session,
  stdout: (text: string) => void,
): number {
  const choices = session.openChoices()
  if (!choices.length) {
    stdout('No open choices.')
    return 0
  }
  stdout(
    [
      ...choices.flatMap((choice) => [
        `${choice.id}: ${choice.title}`,
        `  ${choice.why}`,
        `  At ${choice.sites.map((s) => `${s.file}:${s.line}`).join(', ')}`,
        ...choice.options.map(
          (option) =>
            `  - ${option.id}${option.recommended ? ' (recommended)' : ''}: ${option.label}. ${option.detail}`,
        ),
        '',
      ]),
      `Answer with: ${codemodCommand()} choices answer <id> <option, or skip>`,
    ].join('\n'),
  )
  return 0
}

/** `choices answer <id> <option>` */
export function answerCommand(
  session: Session,
  answer: { id: string; option: string },
  { stdout, stderr }: Output,
): number {
  const choice = session.openChoices().find((c) => c.id === answer.id)
  if (!choice) {
    stderr(`No open choice is named ${answer.id}.`)
    return 1
  }
  if (answer.option === 'skip') {
    session.skipChoice(choice)
    stdout(`Skipped ${choice.title}: the TODOs stay.`)
    return 0
  }
  const option = choice.options.find((o) => o.id === answer.option)
  if (!option) {
    stderr(
      `${answer.id} has ${choice.options.map((o) => o.id).join(', ')} and skip.`,
    )
    return 1
  }
  const { places, left } = session.answer(choice, option)
  stdout(
    `${option.label}: ${places} changed${left ? `, ${left} left to do by hand${option.note ? `: ${option.note}` : ''}` : ''}.`,
  )
  return 0
}
