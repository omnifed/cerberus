import { TRANSFORM_GROUPS, parseCliArgs, usage } from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'

const run = (argv: string[]) => {
  const parsed = parseCliArgs(argv)
  if (parsed.kind !== 'run')
    throw new Error(`Expected a run, got ${parsed.kind}`)
  return parsed.options
}
const names = (argv: string[]) => run(argv).transforms.map((t) => t.name)
const error = (argv: string[]) => {
  const parsed = parseCliArgs(argv)
  return parsed.kind === 'error' ? parsed.message : null
}

describe('parseCliArgs', () => {
  test('runs every v2 transform in order on the current folder by default', () => {
    const options = run(['v2'])
    expect(options.transforms).toEqual(TRANSFORM_GROUPS.v2)
    expect(options.paths).toEqual(['.'])
    expect(options).toMatchObject({
      target: 'v2',
      dryRun: false,
      force: false,
      yes: false,
      plain: false,
      report: undefined,
    })
  })

  test('reads every flag', () => {
    expect(
      run([
        'v2',
        './src',
        'app',
        '--dry-run',
        '--force',
        '-y',
        '--plain',
        '--report',
        'out.json',
      ]),
    ).toMatchObject({
      paths: ['./src', 'app'],
      dryRun: true,
      force: true,
      yes: true,
      plain: true,
      report: 'out.json',
    })
    expect(run(['v2', '--yes']).yes).toBe(true)
  })

  test('runs one named transform', () => {
    expect(names(['v2/imports', 'src'])).toEqual(['v2/imports'])
  })

  test('--transforms picks from the group, in the group order', () => {
    const all = TRANSFORM_GROUPS.v2.map((t) => t.name)
    const picked = all.slice().reverse()
    expect(names(['v2', '--transforms', picked.join(',')])).toEqual(all)
    expect(names(['v2', '--transforms', 'imports'])).toEqual(['v2/imports'])
    expect(names(['v2', '--transforms=v2/imports'])).toEqual(['v2/imports'])
  })

  test('explains what is wrong', () => {
    expect(error([])).toBe('Name a transform to run, such as v2.')
    expect(error(['v3'])).toStartWith(
      'Unknown transform: v3. Use v2, v2/imports',
    )
    expect(error(['v2', '--transforms', 'nope'])).toStartWith(
      'Unknown transform: v2/nope. v2 has v2/imports',
    )
    expect(error(['v2', '--transforms', ' , '])).toBe(
      '--transforms needs at least one name.',
    )
    expect(error(['v2/imports', '--transforms', 'imports'])).toStartWith(
      '--transforms picks from a group.',
    )
    expect(error(['v2', '--report='])).toBe('--report needs a file name.')
    expect(error(['v2', '--nope'])).toContain("Unknown option '--nope'")
  })

  test('help and version', () => {
    expect(parseCliArgs(['--help']).kind).toBe('help')
    expect(parseCliArgs(['-h']).kind).toBe('help')
    expect(parseCliArgs(['--version']).kind).toBe('version')
    expect(parseCliArgs(['-v']).kind).toBe('version')
  })

  test('usage lists the transforms and every flag', () => {
    const text = usage()
    for (const flag of [
      '--dry-run',
      '--force',
      '--transforms',
      '--yes',
      '--plain',
      '--report',
      '--help',
      '--version',
    ]) {
      expect(text).toContain(flag)
    }
    for (const transform of TRANSFORM_GROUPS.v2) {
      expect(text).toContain(transform.name)
    }
  })
})
