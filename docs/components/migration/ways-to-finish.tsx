import { WAYS_TO_FINISH } from '@/data/migration/parts'
import { css } from '@/styled-system/css'
import { Grid } from '@/styled-system/jsx'
import { cerberus } from '@cerberus-design/react'

const way = css({
  borderColor: 'page.border.initial',
  p: 'lg',
  '& + &': {
    borderTopStyle: 'solid',
    borderTopWidth: { base: '1px', md: '0' },
    borderInlineStartStyle: 'solid',
    borderInlineStartWidth: { base: '0', md: '1px' },
    borderColor: 'page.border.initial',
  },
  '&[data-recommended]': { bgColor: 'action.navigation.initial/10' },
})

const steps = css({
  color: 'page.text.200',
  counterReset: 'way',
  display: 'grid',
  fontSize: 'sm',
  gap: '0.625rem',
  lineHeight: '1.5',
  '& > li': {
    counterIncrement: 'way',
    display: 'grid',
    gap: 'sm',
    gridTemplateColumns: '1.25rem minmax(0, 1fr)',
    _before: {
      color: 'page.text.initial',
      content: 'counter(way)',
      fontWeight: '600',
    },
  },
})

export function WaysToFinish() {
  return (
    <Grid
      bgColor="page.surface.initial/80"
      border="1px solid"
      borderColor="page.border.100"
      gap="0"
      gridTemplateColumns={{ base: '1fr', md: '1fr 1fr' }}
      mb="xl"
      overflow="hidden"
      rounded="2xl"
    >
      {WAYS_TO_FINISH.map((item) => (
        <div
          className={way}
          data-recommended={item.recommended || undefined}
          key={item.title}
        >
          <cerberus.p
            color={item.recommended ? 'success.text.100' : 'page.text.200'}
            fontSize="xs"
            fontWeight="600"
          >
            {item.tag}
          </cerberus.p>
          <cerberus.p
            color="page.text.initial"
            fontSize="lg"
            fontWeight="600"
            pb="md"
          >
            {item.title}
          </cerberus.p>
          <ol className={steps}>
            {item.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      ))}
    </Grid>
  )
}
