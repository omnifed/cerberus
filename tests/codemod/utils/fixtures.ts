/**
 * Fixture pairs for a transform: `<case>.input.<ext>` is rewritten and must
 * equal `<case>.output.<ext>` (no output file means "left unchanged"). An
 * optional `<case>.flags.json` lists the expected flags as `"<line>: <message>"`.
 * Running the transform again on the output must change nothing.
 */
import type { Transform } from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { applyTransform } from './run-transform'

export function describeFixtures(
  transform: Transform,
  dir: string,
  options: { dependencies?: Record<string, string> } = {},
) {
  const inputs = readdirSync(dir).filter((f) => /\.input\.\w+$/.test(f))
  describe(`${transform.name} fixtures`, () => {
    test('has fixtures', () => {
      expect(inputs.length).toBeGreaterThan(0)
    })
    for (const input of inputs) {
      const name = input.replace(/\.input\.\w+$/, '')
      const ext = path.extname(input)
      const read = (file: string) => readFileSync(path.join(dir, file), 'utf8')
      const outputFile = `${name}.output${ext}`
      const flagsFile = `${name}.flags.json`
      const source = read(input)
      const expected = existsSync(path.join(dir, outputFile))
        ? read(outputFile)
        : source
      const file = `src/${name}${ext}`
      const run = (code: string) =>
        applyTransform(transform, code, file, options.dependencies)

      test(name, () => {
        const result = run(source)
        expect(result.output).toBe(expected)
        const flags = existsSync(path.join(dir, flagsFile))
          ? JSON.parse(read(flagsFile))
          : []
        expect(result.flags.map((f) => `${f.line}: ${f.message}`)).toEqual(
          flags,
        )
      })

      test(`${name}: a second run changes nothing`, () => {
        expect(run(expected).output).toBe(expected)
      })
    }
  })
}
