/**
 * The migration skill (`packages/codemod/skills/cerberus-v2-migration`): the
 * `skill` command and `--skill` write it where agents look, stamped with
 * the codemod's version; the report's `agent` step points at it; and its
 * references cover every flag rule with the label `RULES` gives it.
 */
import {
  AGENT_DIRS,
  AGENT_PROMPT,
  RULES,
  SKILL_NAME,
  COMMAND_PLACEHOLDER,
  VERSION_PLACEHOLDER,
  choiceProblems,
  defaultAgents,
  handoff,
  main,
  nextSteps,
  packageVersion,
  parseAgents,
  parseCliArgs,
  personItems,
  skillSource,
  writeSkill,
  type Flag,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const SOURCE = skillSource()
const SKILL = readFileSync(path.join(SOURCE, 'SKILL.md'), 'utf8')
const RULES_MD = readFileSync(path.join(SOURCE, 'references/rules.md'), 'utf8')
const PACKAGE = JSON.parse(
  readFileSync(path.resolve(SOURCE, '../../package.json'), 'utf8'),
) as { files: string[] }

let dir: string
const write = (file: string, content: string) => {
  const full = path.join(dir, file)
  mkdirSync(path.dirname(full), { recursive: true })
  writeFileSync(full, content)
}
const read = (file: string) => readFileSync(path.join(dir, file), 'utf8')
const git = (...args: string[]) =>
  spawnSync('git', args, { cwd: dir, encoding: 'utf8' })

async function cli(argv: string[], cwd = dir) {
  const out: string[] = []
  const err: string[] = []
  const code = await main(argv, {
    cwd,
    env: {},
    isTTY: false,
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
  })
  return { code, stdout: out.join('\n'), stderr: err.join('\n') }
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'codemod-skill-'))
  git('init', '-q')
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('the skill files', () => {
  test('ship in the package, named for their folder', () => {
    expect(PACKAGE.files).toContain('skills')
    expect(path.basename(SOURCE)).toBe(SKILL_NAME)
    const front = /^---\n([\s\S]*?)\n---\n/.exec(SKILL)?.[1] ?? ''
    expect(front).toContain(`name: ${SKILL_NAME}`)
    expect(front).toContain(`codemod-version: '${VERSION_PLACEHOLDER}'`)
    // Agents cap a skill description at 1,024 characters
    const description = /description: >-\n([\s\S]*?)\n\w/.exec(front)?.[1]
    expect(description?.replace(/\s+/g, ' ').trim().length).toBeLessThan(1024)
    expect(SKILL).toContain(
      'finish, complete or continue the Cerberus v2 migration',
    )
  })

  test('every reference SKILL.md links to exists', () => {
    const links = [...SKILL.matchAll(/\]\((references\/[\w.-]+)\)/g)].map(
      ([, link]) => link,
    )
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      expect(existsSync(path.join(SOURCE, link))).toBe(true)
    }
  })

  // Every kilobyte is read again on each of the agent's requests
  test('stay small', () => {
    const size = readdirSync(path.join(SOURCE, 'references'))
      .map((file) => readFileSync(path.join(SOURCE, 'references', file)).length)
      .reduce((a, b) => a + b, Buffer.byteLength(SKILL))
    expect(size).toBeLessThan(20 * 1024)
  })

  test('the example choice in SKILL.md is a valid one', () => {
    const json = /```json\n([\s\S]*?)```/.exec(SKILL)?.[1] ?? ''
    write('src/a.tsx', 'exact text, once in the file\n')
    expect(choiceProblems(JSON.parse(json), dir)).toEqual([])
  })

  test('rules.md labels every rule as RULES does', () => {
    // The section that settles a rule: its own heading, else the first one
    // whose text names it
    const sections = RULES_MD.split(/^(?=### )/m).slice(1)
    const label = (heading: string) => {
      const text = heading.split('\n')[0].split(': ').slice(1).join(': ')
      if (text.startsWith('Fix + check')) return 'check'
      if (text.startsWith('Fix')) return 'fix'
      if (text.startsWith('Ask')) return 'ask'
      return text
    }
    const labels = Object.keys(RULES).map((id) => {
      const named = `\`${id}\``
      const section =
        sections.find((s) => s.split('\n')[0].includes(named)) ??
        sections.find((s) => s.includes(named))
      return [id, section ? label(section) : 'missing']
    })
    expect(labels).toEqual(
      Object.entries(RULES).map(([id, rule]) => [id, rule.agent]),
    )
  })
})

describe('writeSkill', () => {
  test('goes to .claude, and to the other agents the project has', () => {
    write('.cursor/rules/a.mdc', 'x')
    write('.github/workflows/ci.yml', 'x')
    expect(defaultAgents(dir)).toEqual(['claude', 'cursor'])
    write('.github/copilot-instructions.md', 'x')
    write('.agents/skills/other/SKILL.md', 'x')
    expect(defaultAgents(dir)).toEqual(['claude', 'agents', 'cursor', 'github'])
  })

  test('copies every file, stamped with the version, from a subfolder too', () => {
    write('apps/web/package.json', '{}')
    const { dirs } = writeSkill({
      cwd: path.join(dir, 'apps/web'),
      agents: ['claude', 'gemini'],
      version: '9.9.9',
    })
    expect(dirs).toEqual([
      `../../.claude/skills/${SKILL_NAME}`,
      `../../.gemini/skills/${SKILL_NAME}`,
    ])
    const target = `.claude/skills/${SKILL_NAME}`
    expect(readdirSync(path.join(dir, target, 'references')).sort()).toEqual(
      readdirSync(path.join(SOURCE, 'references')).sort(),
    )
    expect(read(`${target}/SKILL.md`)).toContain("codemod-version: '9.9.9'")
    expect(read(`${target}/SKILL.md`)).not.toContain(VERSION_PLACEHOLDER)
    expect(read(`${target}/SKILL.md`)).not.toContain(COMMAND_PLACEHOLDER)
    expect(read(`${target}/SKILL.md`)).toContain(
      'npx @cerberus-design/codemod@9.9.9',
    )
    write(`${target}/references/walkthrough.md`, 'from an older codemod')
    write(`${target}/notes.md`, 'mine')
    // A second write replaces the files
    writeSkill({ cwd: dir, agents: ['claude'], version: '9.9.10' })
    expect(read(`${target}/SKILL.md`)).toContain("codemod-version: '9.9.10'")
    expect(
      existsSync(path.join(dir, target, 'references/walkthrough.md')),
    ).toBe(false)
    expect(read(`${target}/notes.md`)).toBe('mine')
  })

  test('parses --agents', () => {
    expect(parseAgents('claude, cursor,claude')).toEqual(['claude', 'cursor'])
    expect(parseAgents('')).toBe('--agents needs at least one agent.')
    expect(parseAgents('vim')).toStartWith('Unknown agent: vim.')
    expect(Object.keys(AGENT_DIRS)).toEqual([
      'claude',
      'agents',
      'cursor',
      'gemini',
      'github',
    ])
  })
})

describe('the CLI', () => {
  test('skill writes the skill and says what to tell the agent', async () => {
    const { code, stdout } = await cli(['skill', '--agents', 'claude,cursor'])
    expect(code).toBe(0)
    expect(stdout).toBe(
      [
        'Added the Cerberus v2 migration skill to .claude/skills and .cursor/skills.',
        `Tell your agent: "${AGENT_PROMPT}".`,
      ].join('\n'),
    )
    expect(read(`.cursor/skills/${SKILL_NAME}/SKILL.md`)).toContain(
      `codemod-version: '${packageVersion()}'`,
    )
  })

  test('bad skill arguments are errors', () => {
    expect(parseCliArgs(['skill', 'src'])).toEqual({
      kind: 'error',
      message: 'skill takes no paths.',
    })
    expect(parseCliArgs(['v2', '--agents', 'vim']).kind).toBe('error')
    expect(parseCliArgs(['skill'])).toEqual({
      kind: 'skill',
      agents: undefined,
    })
  })

  test('--skill writes it after a run, and not in a dry run', async () => {
    write(
      'src/a.tsx',
      "import { Thead } from '@cerberus-design/react'\nexport const A = () => <Thead />\n",
    )
    const dry = await cli(['v2', '--dry-run', '--skill'])
    expect(dry.code).toBe(0)
    expect(existsSync(path.join(dir, '.claude'))).toBe(false)
    expect(dry.stdout).toContain('Then finish: run again without --dry-run')
    const run = await cli(['v2', '--skill', '--force'])
    expect(run.code).toBe(0)
    expect(run.stdout).toContain(
      '(The migration skill is already in .claude/skills.)',
    )
    expect(run.stdout).not.toContain('Add the migration skill:')
    expect(
      existsSync(path.join(dir, `.claude/skills/${SKILL_NAME}/SKILL.md`)),
    ).toBe(true)
  })
})

describe('the agent step and the hand-off', () => {
  test('comes first after the formatter, only for a written run with work left', () => {
    const ids = (options: Parameters<typeof nextSteps>[0]) =>
      nextSteps(options).map((step) => step.id)
    expect(ids({ dryRun: false }).slice(0, 2)).toEqual(['format', 'agent'])
    expect(ids({ dryRun: true })).not.toContain('agent')
    expect(ids({ dryRun: false, written: false })).not.toContain('agent')
    const agent = nextSteps({ dryRun: false, version: '2.1.0' }).find(
      (step) => step.id === 'agent',
    )
    expect(agent?.command).toBe('npx @cerberus-design/codemod@2.1.0 finish')
    expect(agent?.title).toContain(AGENT_PROMPT)
  })

  test('splits flags by what the skill does with each rule', () => {
    const flag = (rule: string): Flag => ({
      transform: 'v2/props',
      rule,
      file: 'a.tsx',
      line: 1,
      message: 'm',
      url: 'https://x/migrating-to-v2#7-prop-and-variant-changes',
      comment: 'c',
    })
    const flags = [
      flag('tag-gradient-usage'),
      flag('tag-gradient-usage'),
      flag('variant-root-conflict'),
      flag('field-part-child'),
      flag('color-mode-string'),
      flag('unknown'),
      flag('tag-filled-secondary-action'),
    ]
    const result = handoff(flags)
    expect(result.fixes).toBe(3)
    expect(result.checks).toBe(1)
    expect(result.asks.map((a) => [a.rule, a.count, a.section])).toEqual([
      ['tag-gradient-usage', 2, '§7'],
      ['variant-root-conflict', 1, '§7'],
    ])
    expect(result.asks[0].summary).not.toContain('`')
    const items = personItems({ flags, errors: [] })
    expect(items.map((item) => item.text.split(':')[0])).toEqual([
      'Choose',
      'Choose',
      'Check by eye',
    ])
  })
})
