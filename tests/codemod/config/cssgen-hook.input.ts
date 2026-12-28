import { definePlugin } from '@pandacss/dev'
import { appendFile, writeFile } from 'node:fs/promises'
import { fromElsewhere } from './hooks'

const minify = ({ content }) => content.replace(/\s+/g, ' ')
function prefix({ content }) {
  if (!content) return
  return '/* ours */' + content
}

export const rewrites = [
  definePlugin({
    name: 'app-url',
    hooks: {
      'cssgen:done': ({ artifact, content }): string | undefined => {
        if (artifact !== 'styles.css') return undefined
        return content.replace(/appUrl\((.*?)\)/g, (_, url) => {
          return `url(${url})`
        })
      },
    },
  }),
  { name: 'a', hooks: { 'cssgen:done': minify } },
  { name: 'b', hooks: { 'cssgen:done': prefix } },
  { name: 'c', hooks: { async 'cssgen:done'(args) { return await format(args.content) } } },
  { name: 'd', hooks: { 'cssgen:done': (args) => (args.path ? args.content.trim() : null) } },
  { name: 'e', hooks: { 'cssgen:done': (args) => args.path && args.content + '\n' } },
  { name: 'f', hooks: { 'cssgen:done': (args) => clean(args.content) ?? undefined } },
]

// These only read the CSS: they still work
export const readers = [
  { name: 'g', hooks: { 'cssgen:done': ({ content }) => console.log(content.length) } },
  { name: 'h', hooks: { 'cssgen:done': async ({ content }) => { await writeFile('a.css', content) } } },
  { name: 'i', hooks: { 'cssgen:done': async ({ content }) => { return await appendFile('a.css', content) } } },
  { name: 'j', hooks: { 'cssgen:done': ({ content }) => void seen.push(content) } },
  { name: 'k', hooks: { 'cssgen:done': ({ content }) => { content.replace(/a/g, () => { return 'b' }); return false } } },
  { name: 'l', hooks: { 'cssgen:done': ({ content }) => { track(content); return content } } },
  { name: 'm', hooks: { 'cssgen:done': fromElsewhere, 'codegen:done': () => 'x' } },
]
