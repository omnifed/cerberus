/** Following a part up to its root (guide §6), across files. */
import {
  discoverFiles,
  searchRoots,
  wrapInRoot,
  type RootSpot,
} from '@cerberus-design/codemod'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { tempApp, type App } from './utils'

let app: App
beforeEach(() => {
  app = tempApp()
  app.write('package.json', JSON.stringify({ dependencies: { next: '16' } }))
})
afterEach(() => app.remove())

const C = "from '@cerberus-design/react'\n"
const PART = `import { Field } ${C}`
const HINT = '<Field.HelperText>Hint</Field.HelperText>'

async function search(files: Record<string, string>): Promise<RootSpot[]> {
  for (const [file, content] of Object.entries(files)) app.write(file, content)
  return searchRoots({ cwd: app.dir, files: discoverFiles(['.'], app.dir) })
}
const verdicts = async (files: Record<string, string>) =>
  (await search(files)).map((s) => `${s.verdict} ${s.part} ${s.file}:${s.line}`)

const page = (jsx: string, imports = '') =>
  `${PART}${imports}export default function Page() {\n  return ${jsx}\n}\n`
const hint = `${PART}export const Hint = () => ${HINT}\n`
const HINT_IMPORT = "import { Hint } from '../src/hint'\n"

describe('has a root: silent', () => {
  test.each<[string, Record<string, string>]>([
    [
      'in the same JSX, through elements and conditions',
      {
        'app/page.tsx': page(
          `<Field label="a"><div>{open ? ${HINT} : null}</div></Field>`,
        ),
      },
    ],
    [
      'in the component that renders it',
      {
        'src/hint.tsx': hint,
        'app/page.tsx': page('<Field label="a"><Hint /></Field>', HINT_IMPORT),
      },
    ],
    [
      'in a wrapper’s children, through a barrel and an alias',
      {
        'tsconfig.json':
          '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } }, }',
        'src/index.ts': "export * from './box'\nexport * from './hint'\n",
        'src/box.tsx': `${PART}export function Box({ children }) {\n  return <Field.Root><p>{children}</p></Field.Root>\n}\n`,
        'src/hint.tsx': hint,
        'app/page.tsx': page(
          '<Box><Hint /></Box>',
          "import { Box, Hint } from '@/index'\n",
        ),
      },
    ],
    [
      'through an alias to a file with a $ in its name',
      {
        'tsconfig.json':
          '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }',
        'src/$&hint.tsx': hint,
        'app/page.tsx': page(
          '<Field><Hint /></Field>',
          "import { Hint } from '@/$&hint'\n",
        ),
      },
    ],
    [
      'in a wrapper that spreads its props, and one with a slot',
      {
        'src/box.tsx': `${PART}export const Box = (props) => <Field {...props} />\nexport const Slot = ({ hint }) => <Field>{hint}</Field>\n`,
        'app/page.tsx': page(
          `<><Box>${HINT}</Box><Slot hint={${HINT}} /></>`,
          "import { Box, Slot } from '../src/box'\n",
        ),
      },
    ],
    [
      'in a Next.js layout above the page',
      {
        'app/layout.tsx': `${PART}export default function Layout({ children }) {\n  return <html><body><Field.Root>{children}</Field.Root></body></html>\n}\n`,
        'app/a/page.tsx': page(HINT),
      },
    ],
    [
      'through a variable, a render function and a list',
      {
        'app/page.tsx': `${PART}export default function Page() {
  const hint = ${HINT}
  const renderHint = () => ${HINT}
  const hints = [1].map((n) => <Field.HelperText key={n}>x</Field.HelperText>)
  return <Field>{hint}{renderHint()}{hints}</Field>
}
`,
      },
    ],
    [
      'through memo, dynamic imports and a config object',
      {
        'src/hint.tsx': `import { memo } from 'react'\n${PART}const Base = () => ${HINT}\nexport const Hint = memo(Base)\nexport const Lazy = () => ${HINT}\n`,
        'src/steps.ts': `import { Hint } from './hint'\nexport const steps = [{ StepView: Hint }]\n`,
        'app/page.tsx': `import dynamic from 'next/dynamic'\n${PART}import { steps } from '../src/steps'
const Lazy = dynamic(() => import('../src/hint').then((m) => m.Lazy))
export default function Page() {
  const [step] = steps
  return <Field><Lazy /><step.StepView /></Field>
}
`,
      },
    ],
    [
      'a part whose family is only used at its root',
      { 'app/page.tsx': page('<Field label="a" helperText="b" />') },
    ],
  ])('%s', async (_, files) => {
    expect(await verdicts(files)).toEqual([])
  })
})

describe('will crash', () => {
  test('next to its root', async () => {
    const [spot, ...rest] = await search({
      'app/page.tsx': page(`<><Field label="a" />\n  ${HINT}</>`),
    })
    expect(rest).toEqual([])
    expect(spot).toMatchObject({
      file: 'app/page.tsx',
      line: 4,
      part: 'Field.HelperText',
      root: 'Field',
      verdict: 'crash',
      v1: false,
    })
    expect(spot.why).toContain('no <Field> around it')
  })

  test('one page of two, and it says which', async () => {
    const spots = await search({
      'src/hint.tsx': hint,
      'app/good/page.tsx': page(
        '<Field><Hint /></Field>',
        "import { Hint } from '../../src/hint'\n",
      ),
      'app/bad/page.tsx': page(
        '<div><Hint /></div>',
        "import { Hint } from '../../src/hint'\n",
      ),
    })
    expect(spots).toHaveLength(1)
    expect(spots[0]).toMatchObject({ file: 'src/hint.tsx', verdict: 'crash' })
    expect(spots[0].from).toEqual(['app/bad/page.tsx:4'])
  })

  test.each<[string, Record<string, string>, string]>([
    [
      'in another component’s root',
      {
        'app/page.tsx': page(
          `<Admonition>${HINT}</Admonition>`,
          `import { Admonition } ${C}`,
        ),
      },
      'crash Field.HelperText app/page.tsx:4',
    ],
    [
      'in an Ark UI root',
      {
        'app/page.tsx': page(
          `<Ark.Root>${HINT}</Ark.Root>`,
          "import { Field as Ark } from '@ark-ui/react'\n",
        ),
      },
      'crash Field.HelperText app/page.tsx:4',
    ],
    [
      'in a wrapper with its root next to the children',
      {
        'src/box.tsx': `${PART}export const Box = ({ children }) => <div><Field />{children}</div>\n`,
        'src/hint.tsx': hint,
        'app/page.tsx': page(
          '<Box><Hint /></Box>',
          `${HINT_IMPORT}import { Box } from '../src/box'\n`,
        ),
      },
      'crash Field.HelperText src/hint.tsx:2',
    ],
    [
      'from the app’s own render call',
      {
        'src/main.tsx': `import { createRoot } from 'react-dom/client'\nimport { Hint } from './hint'\ncreateRoot(document.body).render(<Hint />)\n`,
        'src/hint.tsx': hint,
      },
      'crash Field.HelperText src/hint.tsx:2',
    ],
    [
      'a config object: every place that renders it has no root',
      {
        'src/hint.tsx': hint,
        'src/steps.ts': `import { Hint } from './hint'\nexport const steps = [{ StepView: Hint }]\n`,
        'app/page.tsx': page(
          '<main><step.StepView /></main>',
          "import { steps } from '../src/steps'\nconst [step] = steps\n",
        ),
      },
      'crash Field.HelperText src/hint.tsx:2',
    ],
  ])('%s', async (_, files, expected) => {
    expect(await verdicts(files)).toEqual([expected])
  })

  test('parts inside one another are one spot', async () => {
    expect(
      await verdicts({
        'app/page.tsx': page(
          '<Table.Body><Table.Row><Table.Cell /></Table.Row></Table.Body>',
          `import { Table } ${C}`,
        ),
      }),
    ).toEqual(['crash Table.Body app/page.tsx:4'])
  })

  test('v1 threw here too: said so', async () => {
    const [spot] = await search({
      'app/page.tsx': page('<Dialog>Hi</Dialog>', `import { Dialog } ${C}`),
    })
    expect(spot).toMatchObject({
      verdict: 'crash',
      v1: true,
      root: 'Dialog.Root',
    })
    expect(spot.why).toEndWith('v1 threw here too.')
  })
})

describe('can’t tell: look', () => {
  test.each<[string, Record<string, string>, RegExp]>([
    ['nothing renders it', { 'src/hint.tsx': hint }, /Nothing/],
    [
      'inside a package that may hold a root',
      {
        'app/page.tsx': page(
          `<Shell>${HINT}</Shell>`,
          "import { Shell } from '@acme/ui'\n",
        ),
      },
      /<Shell>/,
    ],
    [
      'passed on as a value',
      {
        'src/hint.tsx': hint,
        'src/list.ts': `import { Hint } from './hint'\nregister(Hint)\n`,
      },
      /passed on as a value/,
    ],
    [
      'a wrapper that takes its element as a prop',
      {
        'src/box.tsx': `${PART}export const Box = ({ as: As, children }) => <As><Field />{children}</As>\n`,
        'app/page.tsx': page(
          `<Box as={Field}>${HINT}</Box>`,
          "import { Box } from '../src/box'\n",
        ),
      },
      /<Box>/,
    ],
  ])('%s', async (_, files, why) => {
    const spots = await search(files)
    expect(spots.map((s) => s.verdict)).toEqual(['look'])
    expect(spots[0].why).toMatch(why)
  })

  test('not for a part that v1 couldn’t render alone', async () => {
    expect(
      await verdicts({
        'src/title.tsx': `import { Dialog } ${C}export const Title = () => <Dialog.Title />\n`,
      }),
    ).toEqual([])
  })
})

test('tests, stories and code without Cerberus are left out', async () => {
  expect(
    await verdicts({
      'app/page.tsx': page('<p />'),
      'src/hint.test.tsx': hint,
      'src/hint.stories.tsx': hint,
      'src/own.tsx':
        "import { Field } from './field'\nexport default () => <Field.HelperText />\n",
    }),
  ).toEqual([])
})

test('a component that renders itself ends', async () => {
  expect(
    await verdicts({
      'src/tree.tsx': `${PART}export const Tree = ({ kids }) => <div>${HINT}{kids.map((k) => <Tree kids={k} />)}</div>\n`,
      'app/page.tsx': page(
        '<Tree kids={[]} />',
        "import { Tree } from '../src/tree'\n",
      ),
    }),
  ).toEqual(['crash Field.HelperText src/tree.tsx:2'])
})

describe('the suggested wrap', () => {
  const spot = (part: string, line: number) =>
    ({ file: 'a.tsx', part, line }) as RootSpot

  test('goes around the part, with its indent', () => {
    const code = `${PART}export const A = () => (
  <main>
    <Field.HelperText>
      Hint
    </Field.HelperText>
  </main>
)
`
    expect(wrapInRoot(code, spot('Field.HelperText', 4)))
      .toBe(`${PART}export const A = () => (
  <main>
    <Field.Root>
      <Field.HelperText>
        Hint
      </Field.HelperText>
    </Field.Root>
  </main>
)
`)
  })

  test('isn’t offered when one part isn’t enough, or it has a key', () => {
    const table = `import { Table } ${C}export const A = () => <Table.Body />\n`
    expect(wrapInRoot(table, spot('Table.Body', 2))).toBeNull()
    const keyed = `${PART}export const A = () => <Field.HelperText key="a" />\n`
    expect(wrapInRoot(keyed, spot('Field.HelperText', 2))).toBeNull()
  })
})
