/**
 * Fixture pairs for a transform, or a group run in CLI order:
 * `<case>.input.<ext>` is rewritten, TODO comments included, and must equal
 * `<case>.output.<ext>` (no output file means "left unchanged"). An optional
 * `<case>.flags.json` lists the expected flags as
 * `"<line> <rule>: <message>"`, with lines in the output. Every flag carries
 * a rule id from `RULES`, written at the end of its TODO comment; only a
 * `legacy-<case>` fixture may hold comments from before rule ids, whose flag
 * the run reports as `unknown` when no transform raises it again.
 *
 * An optional `<case>.panda-config.ts` is the project's Panda config, as
 * `context.panda` returns it for every specifier. Without one, the fixtures
 * see a v2 config with Panda's defaults (`jsxFactory: 'styled'`, `.js`), or
 * the folder's `panda` option.
 *
 * An optional `<case>.dependencies.json` is what `context.dependencies`
 * returns (the merged dependencies of the nearest `package.json`), instead
 * of the folder's `dependencies` option.
 *
 * Running again on the output must change nothing, add no TODO and report the
 * same flags.
 *
 * Re-record after a deliberate change, then review the diff:
 *
 *   CODEMOD_RECORD=1 pnpm --filter tests exec bun test codemod
 */
import {
  RULES,
  TODO_TAG,
  UNKNOWN_RULE,
  readPandaSettings,
  transformSource,
  type PandaConfig,
  type PandaSettings,
  type Transform,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import jscodeshift from 'jscodeshift'
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'

const RECORD = Boolean(process.env.CODEMOD_RECORD)

/** What a v2 config with Panda's defaults sets. */
export const DEFAULT_PANDA: PandaSettings = {
  jsxFactory: 'styled',
  outExtension: 'js',
  outdir: 'styled-system',
}

const todoCount = (source: string) => source.split(TODO_TAG).length - 1

/** Whether a JS/TS output still parses, so no TODO broke the syntax. */
function parses(file: string, source: string) {
  if (!/\.[cm]?[jt]sx?$/.test(file)) return true
  const parser = /\.[cm]?ts$/.test(file) ? 'ts' : 'tsx'
  jscodeshift.withParser(parser)(source)
  return true
}

export function describeFixtures(
  transforms: Transform | Transform[],
  dir: string,
  options: {
    name?: string
    dependencies?: Record<string, string>
    /** The Panda config every fixture sees; `null` for none. */
    panda?: PandaSettings | null
  } = {},
) {
  const list = Array.isArray(transforms) ? transforms : [transforms]
  const name = options.name ?? list.map((t) => t.name).join(' → ')
  const inputs = readdirSync(dir).filter((f) => /\.input\.\w+$/.test(f))
  describe(`${name} fixtures`, () => {
    test('has fixtures', () => {
      expect(inputs.length).toBeGreaterThan(0)
    })
    for (const input of inputs) {
      const fixture = input.replace(/\.input\.\w+$/, '')
      const ext = path.extname(input)
      const at = (file: string) => path.join(dir, file)
      const read = (file: string) => readFileSync(at(file), 'utf8')
      const outputFile = `${fixture}.output${ext}`
      const flagsFile = `${fixture}.flags.json`
      const source = read(input)
      const file = `src/${fixture}${ext}`
      const configFile = `${fixture}.panda-config.ts`
      const dependenciesFile = `${fixture}.dependencies.json`
      const dependencies: Record<string, string> = existsSync(
        at(dependenciesFile),
      )
        ? JSON.parse(read(dependenciesFile))
        : (options.dependencies ?? {})
      const settings = existsSync(at(configFile))
        ? readPandaSettings(read(configFile), 'panda.config.ts')
        : options.panda === undefined
          ? DEFAULT_PANDA
          : options.panda
      const panda: PandaConfig | null = settings && {
        file: 'panda.config.ts',
        ...settings,
      }
      const run = (code: string) =>
        transformSource(code, {
          file,
          transforms: list,
          dependencies: () => dependencies,
          panda: () => panda,
        })
      const flagLines = (result: ReturnType<typeof run>) =>
        result.flags.map((f) => `${f.line} ${f.rule}: ${f.message}`)

      if (RECORD) {
        const result = run(source)
        if (result.output === source) rmSync(at(outputFile), { force: true })
        else writeFileSync(at(outputFile), result.output)
        if (result.flags.length === 0) rmSync(at(flagsFile), { force: true })
        else {
          writeFileSync(
            at(flagsFile),
            `${JSON.stringify(flagLines(result), null, 2)}\n`,
          )
        }
      }

      const expected = existsSync(at(outputFile)) ? read(outputFile) : source
      const expectedFlags: string[] = existsSync(at(flagsFile))
        ? JSON.parse(read(flagsFile))
        : []

      test(fixture, () => {
        const result = run(source)
        expect(result.errors).toEqual([])
        expect(result.output).toBe(expected)
        expect(flagLines(result)).toEqual(expectedFlags)
        expect(parses(file, result.output)).toBe(true)
        // Each flag's comment is in the output, at or above its line
        const lines = result.output.split('\n')
        for (const flag of result.flags) {
          // Only a `legacy-` fixture holds comments from before rule ids
          if (!(fixture.startsWith('legacy-') && flag.rule === UNKNOWN_RULE)) {
            expect(Object.keys(RULES)).toContain(flag.rule)
            expect(RULES[flag.rule as keyof typeof RULES].transform).toBe(
              flag.transform as never,
            )
            expect(flag.comment).toContain(`[${flag.rule}]`)
          }
          expect(flag.comment).not.toBeNull()
          const above = lines.slice(0, flag.line - 1)
          expect(
            above.some((line) => line.includes(flag.comment as string)),
          ).toBe(true)
        }
      })

      test(`${fixture}: a second run changes nothing`, () => {
        const first = run(source)
        const second = run(expected)
        expect(second.output).toBe(expected)
        expect(todoCount(second.output)).toBe(todoCount(expected))
        expect(flagLines(second)).toEqual(expectedFlags)
        expect(second.flags).toEqual(first.flags)
      })
    }
  })
}
