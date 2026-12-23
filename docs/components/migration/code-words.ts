/** Code in a TODO's message: tags, props, dotted names, paths and camelCase. */
const CODE = new RegExp(
  [
    '<\\/?[A-Za-z][^<>]*>',
    '\\b[\\w-]+="[^"]*"',
    '--[a-z][a-z-]*',
    '\\b[A-Z][A-Za-z]+(?:\\.[A-Z][A-Za-z]+)+',
    '\\.?\\/?\\bstyled-system\\/[\\w./-]*\\w',
    '\\b[a-z]+[A-Z]\\w*(?:\\([^)]*\\))?',
  ].join('|'),
  'g',
)

/** Marks the code in a plain-text message as Markdown code. */
export function codeWords(message: string): string {
  return message.replaceAll('`', '').replace(CODE, (word) => `\`${word}\``)
}
