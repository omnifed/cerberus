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

  test('writes a moved string plainly, unless JSX would read it differently', () => {
    const move = (size: string) =>
      applyTransform(
        props,
        `import { Dialog } from '@cerberus-design/react'\nexport const A = () => <Dialog.Root><Dialog size=${size}>Body</Dialog></Dialog.Root>\n`,
      ).output.match(/<Dialog\.Root( size=[^>]*)?>/)?.[1]
    expect(move(`{'sm'}`)).toBe(' size="sm"')
    expect(move('{`sm`}')).toBe(' size="sm"')
    expect(move(`{'say "hi"'}`)).toBe(` size='say "hi"'`)
    // A JSX string has no escapes and decodes entities
    expect(move(`{'a&amp;b'}`)).toBe(` size={'a&amp;b'}`)
    expect(move(`{'a\\nb'}`)).toBe(` size={'a\\nb'}`)
    expect(move(`{'it\\'s "x"'}`)).toBe(` size={'it\\'s "x"'}`)
    expect(move('{size}')).toBe(' size={size}')
  })
})
