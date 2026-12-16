import { props } from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'
import { describeFixtures } from '../utils/fixtures'
import { applyTransform } from '../utils/run-transform'

describeFixtures(props, import.meta.dir)

describe('v2/props', () => {
  test('records the rewrites', () => {
    const { edits } = applyTransform(
      props,
      `import { Button, Text } from '@cerberus-design/react'\n<><Button shape="default" /><Text as="h1" /></>\n`,
    )
    expect(edits.map((e) => `${e.from} → ${e.to}`)).toEqual([
      'shape="default" → shape="squared"',
      '<Text as="h1"> → <cerberus.h1>',
    ])
  })

  test('reuses a cerberus factory the file already imports', () => {
    const { output } = applyTransform(
      props,
      `import { Text, cerberus as c } from '@cerberus-design/react'\nexport const A = () => <><Text as="h1" /><c.p /></>\n`,
    )
    expect(output).toBe(
      `import { c } from '@cerberus-design/react'\nexport const A = () => <><c.h1 /><c.p /></>\n`.replace(
        '{ c }',
        '{ cerberus as c }',
      ),
    )
  })
})
