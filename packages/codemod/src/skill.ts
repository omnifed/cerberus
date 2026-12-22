/**
 * The agent skill that finishes the migration after the codemod
 * (`skills/cerberus-v2-migration`, shipped in this package). `cerberus-codemod
 * skill`, `--skill` and `finish` write it into the project's agent folders, stamped with this codemod's version, so the agent re-runs the
 * same codemod and reads the same report contract.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { findGitRoot } from './discover'
import { codemodCommand } from './guided/command'
import { packageVersion } from './version'

export const SKILL_NAME = 'cerberus-v2-migration'

/** What to tell the agent once the skill is in place. */
export const AGENT_PROMPT = 'Finish the Cerberus v2 migration'

/** The placeholders in SKILL.md that `writeSkill` fills in. */
export const VERSION_PLACEHOLDER = '{{CODEMOD_VERSION}}'
/** The command that runs this codemod. */
export const COMMAND_PLACEHOLDER = '{{CODEMOD}}'

/**
 * The agents whose skills folders the skill goes in, and where each looks,
 * relative to the project root. They all read the same `SKILL.md` format.
 */
export const AGENT_DIRS = {
  claude: '.claude/skills',
  agents: '.agents/skills',
  cursor: '.cursor/skills',
  gemini: '.gemini/skills',
  github: '.github/skills',
} as const

/** References the 2.1 canaries' skill had. */
const RETIRED = ['walkthrough', 'changed-behavior', 'type-errors'].map(
  (name) => `references/${name}.md`,
)

export type AgentId = keyof typeof AGENT_DIRS

export const AGENT_IDS = Object.keys(AGENT_DIRS) as AgentId[]

/**
 * The skill's folder in this package, the same from `src` and `dist`: both
 * sit next to `skills`.
 */
export function skillSource(): string {
  return fileURLToPath(new URL(`../skills/${SKILL_NAME}`, import.meta.url))
}

/** The project root agents read skills from: the git root, else `cwd`. */
export function projectRoot(cwd: string): string {
  return findGitRoot(cwd) ?? cwd
}

/**
 * Where the skill goes when no `--agents` is given: Claude Code's folder,
 * plus each other agent's that the project already has. Copilot's
 * `.github` holds workflows in most repositories, so it counts only with a
 * `.github/skills` folder or Copilot instructions.
 */
export function defaultAgents(root: string): AgentId[] {
  const has = (dir: string) => existsSync(path.join(root, dir))
  return AGENT_IDS.filter((id) => {
    if (id === 'claude') return true
    if (id === 'github') {
      return has(AGENT_DIRS.github) || has('.github/copilot-instructions.md')
    }
    return has(AGENT_DIRS[id].split('/')[0])
  })
}

/** `claude,cursor` → the agent ids, or an error message. */
export function parseAgents(list: string): AgentId[] | string {
  const names = list
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)
  if (!names.length) return '--agents needs at least one agent.'
  const unknown = names.filter((name) => !(name in AGENT_DIRS))
  if (unknown.length) {
    return `Unknown agent: ${unknown.join(', ')}. Use ${AGENT_IDS.join(', ')}.`
  }
  return [...new Set(names as AgentId[])]
}

function files(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? files(full, base) : [path.relative(base, full)]
  })
}

export interface SkillWrite {
  /** The folders written, relative to `cwd`, with `/` separators. */
  dirs: string[]
}

/**
 * Write the skill into each agent's skills folder, replacing an earlier copy
 * of its files. Throws when a file can't be written.
 */
export function writeSkill(options: {
  cwd: string
  agents?: AgentId[]
  version?: string
  /** The skill to copy (tests). */
  source?: string
}): SkillWrite {
  const { cwd, version = packageVersion(), source = skillSource() } = options
  const root = projectRoot(cwd)
  const agents = options.agents ?? defaultAgents(root)
  const list = files(source)
  const dirs: string[] = []
  for (const agent of agents) {
    const target = path.join(root, AGENT_DIRS[agent], SKILL_NAME)
    // Only what an earlier version of this skill wrote
    for (const file of RETIRED) rmSync(path.join(target, file), { force: true })
    for (const file of list) {
      const to = path.join(target, file)
      mkdirSync(path.dirname(to), { recursive: true })
      const text = readFileSync(path.join(source, file), 'utf8')
      writeFileSync(
        to,
        text
          .replaceAll(VERSION_PLACEHOLDER, version)
          .replaceAll(COMMAND_PLACEHOLDER, () => codemodCommand(version)),
      )
    }
    const shown = path.relative(cwd, target).split(path.sep).join('/')
    dirs.push(shown || '.')
  }
  return { dirs }
}

/** `.claude/skills and .cursor/skills`: the folders, without the skill's name. */
export function skillPlaces(dirs: string[]): string {
  const places = dirs.map((dir) =>
    dir.replace(new RegExp(`/${SKILL_NAME}$`), ''),
  )
  return places.length <= 1
    ? (places[0] ?? '')
    : `${places.slice(0, -1).join(', ')} and ${places.at(-1)}`
}
