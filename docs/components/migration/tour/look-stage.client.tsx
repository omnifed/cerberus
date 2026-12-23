'use client'

import { css, cx } from '@/styled-system/css'
import { Grid, Stack } from '@/styled-system/jsx'
import { Close } from '@carbon/icons-react'
import { Tag } from '@cerberus-design/react'
import { useState } from 'react'
import { OptionCards } from './option-cards.client'
import { card } from './styles'

const LOOKS = [
  {
    id: 'secondaryAction',
    label: 'secondaryAction',
    detail: 'The default closable tag, and the closest to a colored one.',
    recommended: true,
  },
  { id: 'page', label: 'page', detail: 'Quieter: a neutral tag.' },
  {
    id: 'danger',
    label: 'danger',
    detail: 'Red. For a warning, it keeps the “pay attention” look.',
  },
] as const

const side = css({
  m: '0',
  pb: '1.625rem',
  pt: '0.75rem',
  px: 'md',
  '& + &': {
    borderInlineStartStyle: 'solid',
    borderInlineStartWidth: '1px',
    borderColor: 'page.border.initial',
  },
  '& > figcaption': {
    color: 'page.text.initial',
    fontSize: '0.8125rem',
    pb: '0.875rem',
  },
  '& > div': { display: 'grid', minH: '9', placeItems: 'center' },
})

/** One of the codemod's choices, with the real component. */
export function LookStage() {
  const [look, setLook] = useState<string>(LOOKS[0].id)
  const palette = LOOKS.find(({ id }) => id === look)?.id ?? LOOKS[0].id

  return (
    <Stack gap="md">
      <Grid
        className={cx(card, css({ overflow: 'hidden' }))}
        gap="0"
        gridTemplateColumns="1fr 1fr"
      >
        <figure className={side}>
          <figcaption>v1</figcaption>
          {/* v1 drew a closable tag as a filled one with a close button */}
          <div inert>
            <Tag gap="sm" palette="info">
              Ferry
              <Close size={16} />
            </Tag>
          </div>
        </figure>
        <figure className={side}>
          <figcaption>v2</figcaption>
          <div inert>
            <Tag onClick={() => undefined} palette={palette}>
              Ferry
            </Tag>
          </div>
        </figure>
      </Grid>
      <OptionCards
        label="Closable tags in a color v2 doesn’t have"
        onChange={setLook}
        options={[...LOOKS]}
        value={look}
      />
    </Stack>
  )
}
