import type { ShikiTransformer } from 'shiki'

interface DiffLinesOptions {
  /** Read every block as a diff, not only the ones marked `diff`. */
  always?: boolean
}

/**
 * Colors a diff in the language it's written in: ` ```tsx diff `. Lines start
 * with `- `, `+ ` or two spaces, so the Markdown is still a diff to read.
 */
export function transformerDiffLines(
  options: DiffLinesOptions = {},
): ShikiTransformer {
  let marks: string[] = []

  return {
    name: 'cerberus:diff-lines',
    preprocess(code, { meta }) {
      marks = []
      if (!options.always && !/(^|\s)diff(\s|$)/.test(meta?.__raw ?? '')) return
      const lines = code.replace(/\n$/, '').split('\n')
      marks = lines.map((line) => line[0] ?? ' ')
      return lines.map((line) => line.slice(2)).join('\n')
    },
    line(node, number) {
      const mark = marks[number - 1]
      if (!marks.length) return
      node.properties['data-diff'] =
        mark === '+' ? 'add' : mark === '-' ? 'remove' : 'same'
      if (mark !== '+' && mark !== '-') return
      // Color and a sign aren't enough for a screen reader
      node.children.unshift({
        type: 'element',
        tagName: 'span',
        properties: { 'data-diff-label': '' },
        children: [
          { type: 'text', value: mark === '+' ? 'Added: ' : 'Removed: ' },
        ],
      })
    },
  }
}
