import {
  diffLineMap,
  fileCommentSyntax,
  findTodos,
  insertTodos,
  todoComment,
  todoText,
} from '@cerberus-design/codemod'
import { describe, expect, test } from 'bun:test'

const URL = 'https://example.com/#a'
const todo = (source: string, line: number, file = 'src/x.tsx') =>
  insertTodos(source, file, [{ line, message: 'Fix it', url: URL }])
const lines = (...list: string[]) => list.join('\n')

describe('todoComment', () => {
  test('uses the syntax of the spot', () => {
    expect(todoComment('js', 'Do', URL)).toBe(`// TODO(cerberus-v2): Do ${URL}`)
    expect(todoComment('jsx', 'Do', URL)).toBe(
      `{/* TODO(cerberus-v2): Do ${URL} */}`,
    )
    expect(todoComment('css', 'Do', URL)).toBe(
      `/* TODO(cerberus-v2): Do ${URL} */`,
    )
    expect(todoComment('html', 'Do', URL)).toBe(
      `<!-- TODO(cerberus-v2): Do ${URL} -->`,
    )
  })

  test('keeps the text on one line and inside the comment', () => {
    expect(todoText('a */ b --> c\n  d', URL)).toBe(
      `TODO(cerberus-v2): a * / b -- > c d ${URL}`,
    )
  })

  test('knows the comment syntax of each file type', () => {
    expect(fileCommentSyntax('a.tsx')).toBe('js')
    expect(fileCommentSyntax('a.mjs')).toBe('js')
    expect(fileCommentSyntax('a.scss')).toBe('css')
    expect(fileCommentSyntax('a.css')).toBe('css')
    expect(fileCommentSyntax('a.htm')).toBe('html')
    expect(fileCommentSyntax('a.json')).toBeNull()
  })
})

describe('insertTodos', () => {
  test('writes nothing for a file without comments', () => {
    const result = todo('{}\n', 1, 'a.json')
    expect(result).toMatchObject({ source: '{}\n', comments: [null], added: 0 })
  })

  test('indents like the line it sits above', () => {
    const result = todo(lines('function a() {', '    go()', '}'), 2)
    expect(result.source).toBe(
      lines(
        'function a() {',
        `    // TODO(cerberus-v2): Fix it ${URL}`,
        '    go()',
        '}',
      ),
    )
    expect(result.added).toBe(1)
    expect(result.map.forward(2)).toBe(3)
    expect(result.map.backward(2)).toBe(2)
    expect(result.map.backward(3)).toBe(2)
  })

  test('moves above a multi-line template literal or string', () => {
    const source = lines('const a = `one', 'two', '  three`')
    expect(todo(source, 3, 'a.ts').source.split('\n')[0]).toBe(
      `// TODO(cerberus-v2): Fix it ${URL}`,
    )
    const string = lines("const b = 'one\\", "two'")
    expect(todo(string, 2, 'a.ts').source.split('\n')[0]).toStartWith('//')
  })

  test('moves above a block comment the line starts in', () => {
    const source = lines('/*', ' * note', ' */', 'x()')
    expect(todo(source, 2, 'a.ts').source.split('\n')[0]).toStartWith('//')
  })

  test('uses a JSX comment between children', () => {
    const source = lines(
      'const a = (',
      '  <div',
      '    id="x"',
      '  >',
      '    Text',
      '    <b />',
      '  </div>',
      ')',
    )
    const jsx = `{/* TODO(cerberus-v2): Fix it ${URL} */}`
    const at = (line: number) => todo(source, line).source.split('\n')[line - 1]
    expect(at(2)).toBe(`  // TODO(cerberus-v2): Fix it ${URL}`)
    // Between attributes a line comment is valid JSX
    expect(at(3)).toBe(`    // TODO(cerberus-v2): Fix it ${URL}`)
    expect(at(5)).toBe(`    ${jsx}`)
    expect(at(6)).toBe(`    ${jsx}`)
    expect(at(7)).toBe(`  ${jsx}`)
  })

  test('uses a JSX comment in fragments', () => {
    const source = lines('const a = (', '  <>', '    <b />', '  </>', ')')
    expect(todo(source, 3).source.split('\n')[2]).toStartWith('    {/*')
  })

  test('moves an HTML line inside a tag up to where the tag opens', () => {
    const source = lines('<html', '  lang="en"', '  data-x', '>', '</html>')
    const result = todo(source, 3, 'a.html')
    expect(result.source.split('\n')[0]).toBe(
      `<!-- TODO(cerberus-v2): Fix it ${URL} -->`,
    )
  })

  test('keeps a TODO that is already there, whatever its link', () => {
    const source = lines(
      `// TODO(cerberus-v2): Other ${URL}`,
      '// TODO(cerberus-v2): Fix it https://example.com/#moved',
      'x()',
    )
    expect(todo(source, 3, 'a.ts')).toMatchObject({ source, added: 0 })
  })

  test('adds one comment for the same message twice', () => {
    const result = insertTodos('x()\n', 'a.ts', [
      { line: 1, message: 'Fix it', url: URL },
      { line: 1, message: 'Fix it', url: URL },
      { line: 9, message: 'Past the end', url: URL },
    ])
    expect(result.added).toBe(2)
    expect(result.source.split('\n')).toHaveLength(4)
  })
})

describe('findTodos', () => {
  test('reads --!> endings, spaced */ }, and a link glued to the message', () => {
    const found = findTodos(
      lines(
        `<!-- TODO(cerberus-v2): Bang ${URL} --!>`,
        `{/* TODO(cerberus-v2): Spaced ${URL} */  }`,
        `// TODO(cerberus-v2): Glued:${URL}`,
        '// TODO(cerberus-v2): Ends in a brace }',
        '// TODO(cerberus-v2):',
        'code()',
      ),
    )
    expect(found.map(({ message, url }) => [message, url])).toEqual([
      ['Bang', URL],
      ['Spaced', URL],
      ['Glued:', URL],
      ['Ends in a brace }', ''],
      ['', ''],
    ])
  })

  test('stays fast on long runs of spaces (CodeQL js/polynomial-redos)', () => {
    const spaces = ' '.repeat(100_000)
    const start = performance.now()
    const found = findTodos(`// TODO(cerberus-v2): a${spaces}b${spaces}-->x\n`)
    expect(performance.now() - start).toBeLessThan(500)
    expect(found[0].message).toBe(`a${spaces}b${spaces}-->x`)
  })

  test('reads each comment syntax back', () => {
    const source = lines(
      `// TODO(cerberus-v2): One ${URL}`,
      `  {/* TODO(cerberus-v2): Two ${URL} */}`,
      'code()',
      '/* TODO(cerberus-v2): Three, no link */',
      `<!-- TODO(cerberus-v2): Four ${URL} -->`,
      '.a {}',
    )
    expect(findTodos(source)).toEqual([
      {
        commentLine: 1,
        line: 3,
        comment: `// TODO(cerberus-v2): One ${URL}`,
        message: 'One',
        url: URL,
      },
      {
        commentLine: 2,
        line: 3,
        comment: `{/* TODO(cerberus-v2): Two ${URL} */}`,
        message: 'Two',
        url: URL,
      },
      {
        commentLine: 4,
        line: 6,
        comment: '/* TODO(cerberus-v2): Three, no link */',
        message: 'Three, no link',
        url: '',
      },
      {
        commentLine: 5,
        line: 6,
        comment: `<!-- TODO(cerberus-v2): Four ${URL} -->`,
        message: 'Four',
        url: URL,
      },
    ])
  })
})

describe('diffLineMap', () => {
  test('is the identity for equal sources', () => {
    const map = diffLineMap('a\nb', 'a\nb')
    expect([map.forward(2), map.backward(2)]).toEqual([2, 2])
  })

  test('maps kept, rewritten, added and deleted lines', () => {
    const map = diffLineMap(
      lines('a', 'b', 'c', 'd', 'e'),
      lines('a', 'B1', 'B2', 'B3', 'd', 'new', 'e'),
    )
    // b, c → B1, B2 (B3 has no old line of its own: it maps to c)
    expect([1, 2, 3, 4, 5].map(map.forward)).toEqual([1, 2, 3, 5, 7])
    expect([1, 2, 3, 4, 5, 6, 7].map(map.backward)).toEqual([
      1, 2, 3, 3, 4, 5, 5,
    ])
    const deleted = diffLineMap(lines('a', 'b', 'c'), lines('a', 'c'))
    expect(deleted.forward(2)).toBe(2)
    // New nodes have line 0, which stays 0
    expect(deleted.forward(0)).toBe(0)
  })
})
