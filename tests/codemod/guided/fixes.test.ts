/** Suggested fixes and answers, on small sources. */
import {
  RULE_CHOICES,
  applyOption,
  fixFor,
  type Fix,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'

const TODO = (rule: string) =>
  `// TODO(cerberus-v2): message https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#5 [${rule}]`

/** The source with a TODO above the line that has `at`, and that TODO. */
function flagged(rule: string, source: string, at: string) {
  const lines = source.split('\n')
  const index = lines.findIndex((line) => line.includes(at))
  const comment = TODO(rule)
  lines.splice(index, 0, comment)
  return {
    source: lines.join('\n'),
    todo: {
      rule,
      message: 'message',
      url: '',
      line: index + 2,
      commentLine: index + 1,
      comment,
    } as never,
  }
}
const fix = (rule: string, source: string, at: string): Fix | null => {
  const { source: text, todo } = flagged(rule, source, at)
  return fixFor(text, 'a.tsx', todo)
}
const answer = (rule: string, option: string, source: string, at: string) => {
  const { source: text, todo } = flagged(rule, source, at)
  return applyOption(text, 'a.tsx', todo, option)
}

describe('Panda value types', () => {
  const source = `import type { CssProperties, UtilityValues } from 'styled-system/types'

export interface Theme {
  both: UtilityValues['colors'] | CssProperties['color']
  mixed: UtilityValues['gap'] | CssProperties['color']
  alone: CssProperties['width']
}
`
  // Two edits of one union used to overlap, and `check` crashed on the result
  test('a union is rewritten once, members included', () => {
    const result = fix('css-properties-type-removed', source, 'import type')
    expect(result?.confidence).toBe('certain')
    expect(result?.source).toContain("both: SystemProperties['color']\n")
    expect(result?.source).toContain(
      "mixed: SystemProperties['gap'] | PropertyValueMap['color']\n",
    )
    expect(result?.source).toContain("alone: PropertyValueMap['width']\n")
    expect(result?.source).not.toContain('TODO')
  })
})

describe('the gradient tag answers', () => {
  const source = `import { Tag } from '@cerberus-design/react'

export const New = () => (
  <Tag gradient="charon-light" usage="filled" shape="square">
    New
  </Tag>
)
`
  test('filled, the recommended one, keeps the gradient', () => {
    expect(RULE_CHOICES['tag-gradient-usage'].options[0].id).toBe('filled')
    const out = answer('tag-gradient-usage', 'filled', source, '<Tag')
    expect(out).toContain('<Tag gradient="charon-light" shape="square">')
  })

  test('outlined says so', () => {
    const out = answer('tag-gradient-usage', 'outlined', source, '<Tag')
    expect(out).toContain('gradient="charon-light" usage="outlined"')
  })

  test('every option of every rule choice exists and one is recommended', () => {
    for (const choice of Object.values(RULE_CHOICES)) {
      expect(choice.options.filter((o) => o.recommended)).toHaveLength(1)
      expect(choice.options[0].recommended).toBe(true)
    }
  })
})

test('code that does not parse gets no suggestion, and no crash', () => {
  expect(
    fix('css-properties-type-removed', 'import type {\n', 'import'),
  ).toBeNull()
})
