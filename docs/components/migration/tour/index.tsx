import { TOUR_STEPS } from '@/data/migration/tour'
import tour from '@/data/migration/tour.json'
import { getShikiOptions } from '@/lib/shiki'
import { codeToHtml } from 'shiki'
import { TourExplorer } from './explorer.client'
import { Inline } from '../inline'
import { CheckStage } from './check-stage'
import { FixStage } from './fix-stage.client'
import { Code } from '../code'

const TODO = /TODO\(cerberus-v2\)/

/** Shortens a TODO's message and link: the tour shows where they go. */
const shortTodo = (source: string) =>
  source.replace(
    /(TODO\(cerberus-v2\): )(.{0,34}\w)\b.*? https:\S+( \[[a-z-]+\])/g,
    '$1$2…$3',
  )

/** Highlights a file, and marks the lines the other version doesn't have. */
async function pane(source: string, other: string, lang: string) {
  const lines = source.trimEnd().split('\n')
  const kept = new Set(other.split('\n').map((line) => line.trim()))
  return codeToHtml(lines.join('\n'), {
    ...getShikiOptions(lang),
    transformers: [
      {
        line(node, number) {
          const line = lines[number - 1]
          if (TODO.test(line)) node.properties['data-mark'] = 'todo'
          else if (line.trim() && !kept.has(line.trim()))
            node.properties['data-mark'] = 'changed'
        },
      },
    ],
  })
}

/** A whole codemod run on a sample app, one step at a time. */
export async function CodemodTour() {
  // Components first: they show the most, and where a TODO goes
  const shown = tour
    .filter((file) => file.before && file.after)
    .sort((a, b) => Number(b.file.endsWith('x')) - Number(a.file.endsWith('x')))
  const files = await Promise.all(
    shown.map(async ({ file, before = '', after = '' }) => {
      const lang = file.endsWith('.tsx') ? 'tsx' : 'ts'
      const short = shortTodo(after)
      return {
        file,
        v1: await pane(before, after, lang),
        v2: await pane(short, before, lang),
      }
    }),
  )

  return (
    <TourExplorer
      check={<CheckStage files={tour.length} />}
      edits={tour.map(({ file, edits }) => ({ file, edits }))}
      files={files}
      fix={
        <FixStage
          fixed={
            <Code
              lang="tsx"
              source={
                '<Field.Root>\n  <Field.HelperText>…</Field.HelperText>\n</Field.Root>'
              }
            />
          }
          suggested={
            <Code
              diff
              lang="tsx"
              source={
                '- <Field.HelperText>…</Field.HelperText>\n+ <Field.Root>\n+   <Field.HelperText>…</Field.HelperText>\n+ </Field.Root>'
              }
            />
          }
        />
      }
      texts={TOUR_STEPS.map((step) => (
        <Inline key={step.label}>{step.text}</Inline>
      ))}
    />
  )
}
