'use client'

import { Grid } from '@/styled-system/jsx'
import { For, Tag, cerberus } from '@cerberus-design/react'
import { Fragment } from 'react'
import { closableTagPalettes, closableTagUsages } from './data'

// Each usage, then each usage while pending
const COLUMNS = [false, true].flatMap((pending) =>
  closableTagUsages.map((usage) => ({ usage, pending })),
)

export function ClosableDemo() {
  const handleClick = () => {
    console.log('Clicked!')
  }

  return (
    <Grid
      alignItems="center"
      columnGap="md"
      px="lg"
      rowGap="md"
      w="full"
      // The column count comes from the spec, so Panda can't extract it
      style={{
        gridTemplateColumns: `repeat(${COLUMNS.length + 1}, max-content)`,
      }}
    >
      <span />
      <For each={COLUMNS}>
        {({ usage, pending }) => (
          <cerberus.small key={`${usage}:${pending}`} color="page.text.100">
            {usage}
            {pending && ' + pending'}
          </cerberus.small>
        )}
      </For>

      <For each={closableTagPalettes}>
        {(palette) => (
          <Fragment key={palette}>
            <cerberus.small>{palette}:</cerberus.small>

            <For each={COLUMNS}>
              {({ usage, pending }) => (
                <cerberus.div key={`${palette}:${usage}:${pending}`}>
                  <Tag
                    palette={palette}
                    usage={usage}
                    pending={pending}
                    onClick={handleClick}
                  >
                    Label
                  </Tag>
                </cerberus.div>
              )}
            </For>
          </Fragment>
        )}
      </For>
    </Grid>
  )
}
