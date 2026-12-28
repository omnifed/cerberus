/**
 * A TODO names a line, not an element. With several elements on the line, a
 * fix changes the flagged one, or nothing when it can't tell which that is
 * (#2961).
 */
import {
  Session,
  applyOption,
  findTodos,
  fixFor,
  main,
  type Fix,
} from '@cerberus-design/codemod'
import { afterEach, describe, expect, test } from 'bun:test'
import { tempApp, type App } from './utils'

const REACT = '@cerberus-design/react'
const CLOSABLE = (palette: string) =>
  `Closable tags take palette secondaryAction, page or danger in v2, not ${palette}.`

/** A file with one line of JSX, and a TODO for `rule` above it. */
function file(rule: string, jsx: string, names: string, message = 'message') {
  return `import { ${names} } from '${REACT}'

export const View = (p: any) => (
  // TODO(cerberus-v2): ${message} https://cerberus.digitalu.design/docs#5 [${rule}]
  ${jsx}
)
`
}
const todoIn = (source: string) => findTodos(source)[0]
/** The line of JSX after a change, or null when nothing changed. */
const line = (source: string | null | undefined) =>
  source
    ? (/=> \(\n\s*([\s\S]*?)\n\)/.exec(source)?.[1] ?? source).trim()
    : null

const fix = (...args: Parameters<typeof file>): Fix | null => {
  const source = file(...args)
  return fixFor(source, 'a.tsx', todoIn(source))
}
const fixed = (...args: Parameters<typeof file>) => line(fix(...args)?.source)
const answered = (option: string, ...args: Parameters<typeof file>) => {
  const source = file(...args)
  return line(applyOption(source, 'a.tsx', todoIn(source), option))
}

describe('a fix applied without asking', () => {
  test('a parent with the same prop keeps it', () => {
    const result = fix(
      'tag-closable-shape',
      '<div shape="round"><Tag onClick={p.b} shape="square">x</Tag></div>',
      'Tag',
    )
    expect(result?.confidence).toBe('certain')
    expect(line(result?.source)).toBe(
      '<div shape="round"><Tag onClick={p.b}>x</Tag></div>',
    )
  })

  test('the inner tag changes, not the one around it', () => {
    expect(
      fixed(
        'tag-closable-shape',
        '<Tag shape="pill"><Tag onClick={p.b} shape="square">x</Tag></Tag>',
        'Tag',
      ),
    ).toBe('<Tag shape="pill"><Tag onClick={p.b}>x</Tag></Tag>')
    expect(
      fixed(
        'tag-closable-palette',
        '<Tag palette="page"><Tag onClick={p.b} palette="page">x</Tag></Tag>',
        'Tag',
      ),
    ).toBe(
      '<Tag palette="page"><Tag onClick={p.b} palette="secondaryAction">x</Tag></Tag>',
    )
  })

  test('the tooltip with a placement keeps it', () => {
    expect(
      fixed(
        'tooltip-positioning-placement',
        `<Tooltip content="a" positioning={{ ...p.a, 'placement': 'left' }}><Tooltip content="b" positioning={p.at}>x</Tooltip></Tooltip>`,
        'Tooltip',
      ),
    ).toBe(
      `<Tooltip content="a" positioning={{ ...p.a, 'placement': 'left' }}><Tooltip content="b" positioning={{ placement: 'bottom', ...p.at }}>x</Tooltip></Tooltip>`,
    )
  })

  test('bgStyle is renamed on the progress circle only', () => {
    expect(
      fixed(
        'circular-progress-bg-style',
        '<Box bgStyle="a"><CircularProgress now={1} bgStyle="filled" /></Box>',
        'CircularProgress',
      ),
    ).toBe('<Box bgStyle="a"><CircularProgress now={1} usage="filled" /></Box>')
  })

  test('follows an alias, a namespace import and a v1 name', () => {
    expect(
      fixed(
        'tag-closable-shape',
        '<div shape="round"><Chip onClick={p.b} shape="square">x</Chip></div>',
        'Tag as Chip',
      ),
    ).toBe('<div shape="round"><Chip onClick={p.b}>x</Chip></div>')
    const namespace = `import * as C from '${REACT}'
export const View = (p: any) => (
  // TODO(cerberus-v2): message https://a.b [tag-closable-shape]
  <div shape="round"><C.Tag onClick={p.b} shape="square">x</C.Tag></div>
)
`
    expect(line(fixFor(namespace, 'a.tsx', todoIn(namespace))?.source)).toBe(
      '<div shape="round"><C.Tag onClick={p.b}>x</C.Tag></div>',
    )
    expect(
      fixed(
        'file-upload-content-removed',
        '<section><Drop className="a">x</Drop></section>',
        'FileUploadContent as Drop',
      ),
    ).toContain(
      `<section><div className={cx(fileUploader().label, 'a')}>x</div></section>`,
    )
    expect(
      fixed(
        'file-upload-content-removed',
        '<Files.Content>x</Files.Content>',
        'FileUploadParts as Files',
      ),
    ).toContain('<div className={fileUploader().label}>x</div>')
  })

  test('another library’s Tag is not ours', () => {
    const source = `import { Tag } from 'other'
export const View = (p: any) => (
  // TODO(cerberus-v2): message https://a.b [tag-closable-shape]
  <svg:g><Tag onClick={p.b} shape="square">x</Tag></svg:g>
)
`
    expect(fixFor(source, 'a.tsx', todoIn(source))).toBeNull()
  })

  test('of two on the line, only one is what the rule flags', () => {
    expect(
      fixed(
        'tag-closable-shape',
        '<><Tag shape="pill">a</Tag><Tag onClick={p.b} shape="square">b</Tag></>',
        'Tag',
      ),
    ).toBe('<><Tag shape="pill">a</Tag><Tag onClick={p.b}>b</Tag></>')
  })

  test('two flagged alike share one TODO: neither changes', () => {
    expect(
      fix(
        'tag-closable-shape',
        '<><Tag onClick={p.a} shape="pill">a</Tag><Tag onClick={p.b} shape="square">b</Tag></>',
        'Tag',
      ),
    ).toBeNull()
  })

  test('the flagged element was changed by hand: nothing else is', () => {
    expect(
      fix(
        'tag-closable-shape',
        '<div shape="round"><Tag onClick={p.b}>x</Tag></div>',
        'Tag',
      ),
    ).toBeNull()
  })
})

describe('a suggested fix', () => {
  const CHILDREN = [
    ['circular-progress-children', 'CircularProgress', 'CircularProgress'],
    ['progress-bar-children', 'ProgressBar', 'ProgressBar'],
    ['clipboard-copy-text-children', 'Clipboard', 'Clipboard.CopyText'],
    ['clipboard-indicator-children', 'Clipboard', 'Clipboard.Indicator'],
    ['dialog-close-icon-trigger-children', 'Dialog', 'Dialog.CloseIconTrigger'],
    [
      'field-status-indicator-children',
      'Field',
      'Field.StatusIndicatorWithIcon',
    ],
  ]
  test.each(CHILDREN)('%s keeps what is around it', (rule, names, name) => {
    expect(
      fixed(
        rule,
        `<section><h1>Keep me</h1><${name}>{p.x}</${name}></section>`,
        names,
      ),
    ).toBe(`<section><h1>Keep me</h1><${name} /></section>`)
  })

  test('a spread next to it still means no suggestion', () => {
    expect(
      fix(
        'progress-bar-children',
        '<section><h1>Keep me</h1><ProgressBar {...p}>{p.x}</ProgressBar></section>',
        'ProgressBar',
      ),
    ).toBeNull()
  })

  test('one without children is not the flagged one', () => {
    expect(
      fixed(
        'progress-bar-children',
        '<><ProgressBar now={1} /><ProgressBar now={2}> </ProgressBar></>',
        'ProgressBar',
      ),
    ).toBe('<><ProgressBar now={1} /><ProgressBar now={2} /></>')
  })

  test('a children prop is flagged too, so two are not one', () => {
    expect(
      fix(
        'progress-bar-children',
        '<><ProgressBar children={p.a} /><ProgressBar>{p.b}</ProgressBar></>',
        'ProgressBar',
      ),
    ).toBeNull()
  })

  test('the value goes on the item group, not on the element around it', () => {
    expect(
      fixed(
        'accordion-item-group-value',
        '<li key={p.id}><Accordion.ItemGroup heading="Two words">x</Accordion.ItemGroup></li>',
        'Accordion',
      ),
    ).toBe(
      '<li key={p.id}><Accordion.ItemGroup heading="Two words" value="two-words">x</Accordion.ItemGroup></li>',
    )
    // One with a value, or a spread that can hold it, isn't flagged
    expect(
      fixed(
        'accordion-item-group-value',
        '<><Accordion.ItemGroup value="a" heading="A" /><Accordion.ItemGroup {...p} heading="B" /><Accordion.ItemGroup heading="C" /></>',
        'Accordion',
      ),
    ).toBe(
      '<><Accordion.ItemGroup value="a" heading="A" /><Accordion.ItemGroup {...p} heading="B" /><Accordion.ItemGroup heading="C" value="c" /></>',
    )
  })
})

describe('a choice', () => {
  const GRADIENT =
    '<Tag gradient="styx-light" usage="outlined"><Chip gradient="charon-light" usage="filled">New one</Chip></Tag>'

  test('changes the filled gradient tag, not the outlined one', () => {
    const args = ['tag-gradient-usage', GRADIENT, 'Tag, Tag as Chip'] as const
    expect(answered('filled', ...args)).toBe(
      '<Tag gradient="styx-light" usage="outlined"><Chip gradient="charon-light">New one</Chip></Tag>',
    )
    expect(answered('outlined', ...args)).toBe(
      '<Tag gradient="styx-light" usage="outlined"><Chip gradient="charon-light" usage="outlined">New one</Chip></Tag>',
    )
  })

  test('the palette the TODO names picks one of two tags', () => {
    const tags =
      '<><Tag onClick={p.a} palette="info">a</Tag><Tag onClick={p.b} palette="success">b</Tag></>'
    expect(
      answered(
        'danger',
        'tag-closable-palette',
        tags,
        'Tag',
        CLOSABLE('success'),
      ),
    ).toBe(
      '<><Tag onClick={p.a} palette="info">a</Tag><Tag onClick={p.b} palette="danger">b</Tag></>',
    )
    const page = 'v1 rendered a closable page Tag as secondaryAction; v2 …'
    expect(
      fixed(
        'tag-closable-palette',
        '<><Tag onClick={p.a} palette="info">a</Tag><Tag onClick={p.b} palette="page">b</Tag></>',
        'Tag',
        page,
      ),
    ).toBe(
      '<><Tag onClick={p.a} palette="info">a</Tag><Tag onClick={p.b} palette="secondaryAction">b</Tag></>',
    )
    // A message that names none can't tell them apart
    expect(answered('danger', 'tag-closable-palette', tags, 'Tag')).toBeNull()
  })

  test('two alike share one TODO: neither changes', () => {
    expect(
      answered(
        'danger',
        'tag-closable-palette',
        '<><Tag onClick={p.a} palette="info">a</Tag><Tag onClick={p.b} palette="info">b</Tag></>',
        'Tag',
        CLOSABLE('info'),
      ),
    ).toBeNull()
  })
})

describe('after a real run on one-line code', () => {
  let app: App | undefined
  afterEach(() => app?.remove())

  /** Runs the codemod on `src/a.tsx`, and opens what it left. */
  async function run(source: string, version = '^1.9.0') {
    app = tempApp()
    app.write(
      'package.json',
      JSON.stringify({ dependencies: { [REACT]: version } }),
    )
    app.write('src/a.tsx', source)
    const code = await main(
      ['v2', '--force', '--report', 'cerberus-v2-report.json'],
      {
        cwd: app.dir,
        env: {},
        isTTY: false,
        stdout: () => {},
        stderr: () => {},
      },
    )
    expect(code).toBe(0)
    return new Session(app.dir)
  }
  const code = () => app!.read('src/a.tsx')

  test('applyCertain drops shape from the tag, not its parent', async () => {
    const guided = await run(
      `import { Tag as Chip } from '${REACT}'
export const View = (p: any) => <div shape="round"><Chip onClick={p.b} shape="square">x</Chip></div>
`,
    )
    expect(code()).toContain('[tag-closable-shape]')
    expect(await guided.applyCertain()).toBe(1)
    expect(code()).toContain(
      '=> <div shape="round"><Chip onClick={p.b}>x</Chip></div>',
    )
    expect(code()).not.toContain('TODO')
  })

  test('applyCertain leaves two it cannot tell apart, with their TODO', async () => {
    const guided = await run(
      `import { Tag } from '${REACT}'
export const View = (p: any) => <><Tag onClick={p.a} shape="pill">a</Tag><Tag onClick={p.b} shape="square">b</Tag></>
`,
    )
    const before = code()
    expect(before.match(/\[tag-closable-shape\]/g)).toHaveLength(1)
    expect(await guided.applyCertain()).toBe(0)
    expect(code()).toBe(before)
    expect(guided.sites()).toHaveLength(1)
  })

  test('a suggestion keeps the heading next to the bar', async () => {
    // Cerberus 2 in package.json: the children could be meant, so it asks
    const guided = await run(
      `import { ProgressBar } from '${REACT}'
export const View = (p: any) => <section><h1>Keep me</h1><ProgressBar now={1}>{p.x}</ProgressBar></section>
`,
      '^2.0.0',
    )
    const [site] = guided.sites()
    expect(site.rule).toBe('progress-bar-children')
    expect(guided.applySuggestion(site)).toBe(true)
    expect(code()).toContain(
      '=> <section><h1>Keep me</h1><ProgressBar now={1} /></section>',
    )
  })

  test('the example from the issue keeps its clipboard', async () => {
    const guided = await run(
      `import { Clipboard } from '${REACT}'
export const View = () => <Clipboard.Root value="a"><Clipboard.Control><Clipboard.Input /><Clipboard.Indicator>x</Clipboard.Indicator></Clipboard.Control></Clipboard.Root>
`,
    )
    const [site] = guided.sites()
    expect(guided.applySuggestion(site)).toBe(true)
    expect(code()).toContain(
      '<Clipboard.Input /><Clipboard.Indicator /></Clipboard.Control></Clipboard.Root>',
    )
  })

  test('a choice shows the text and colors of the flagged tag', async () => {
    const guided = await run(
      `import { Tag } from '${REACT}'
export const View = () => <Tag gradient="styx-light" usage="outlined">Around <Tag gradient="charon-light" usage="filled">New one</Tag></Tag>
`,
    )
    const [choice] = guided.choices()
    expect(choice.sites.map(({ values }) => values)).toEqual([
      { text: 'New one', gradient: 'charon-light' },
    ])
  })

  test('one answer settles two palettes on one line, each by its own TODO', async () => {
    const guided = await run(
      `import { Tag } from '${REACT}'
export const View = (p: any) => <Tag palette="info"><Tag onClick={p.a} palette="info">a</Tag><Tag onClick={p.b} palette="success">b</Tag></Tag>
`,
    )
    const [choice] = guided.choices()
    expect(choice.sites.map(({ values }) => values?.palette)).toEqual([
      'info',
      'success',
    ])
    expect(guided.answer(choice, choice.options[0])).toEqual({
      places: 2,
      left: 0,
    })
    expect(code()).toContain(
      '=> <Tag palette="info"><Tag onClick={p.a} palette="secondaryAction">a</Tag><Tag onClick={p.b} palette="secondaryAction">b</Tag></Tag>',
    )
    expect(code()).not.toContain('TODO')
  })
})
