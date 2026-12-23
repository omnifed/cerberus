import {
  MIGRATION_STEPS,
  type MigrationStep,
  type Who,
} from '@/data/migration/steps'
import { Grid, Stack } from '@/styled-system/jsx'
import { css } from '@/styled-system/css'
import { cerberus } from '@cerberus-design/react'
import { Code } from './code'
import { Inline } from './inline'
import { StepsExplorer } from './steps-explorer.client'
import { WhoLabel } from './who'

/** The eight steps, and who does what in each one. */
export function MigrationSteps() {
  return (
    <StepsExplorer
      panels={MIGRATION_STEPS.map((step) => (
        <Panel key={step.id} step={step} />
      ))}
    />
  )
}

function Panel(props: { step: MigrationStep }) {
  const { step } = props
  return (
    <>
      <Stack gap="sm">
        <WhoLabel who={step.who} />
        <cerberus.p
          color="page.text.initial"
          fontSize="xl"
          fontWeight="600"
          lineHeight="1.3"
        >
          {step.title}
        </cerberus.p>
        <cerberus.p
          color="page.text.200"
          fontSize="0.9375rem"
          lineHeight="1.55"
        >
          <Inline>{step.lede}</Inline>
        </cerberus.p>
      </Stack>
      {step.code && <Code {...step.code} />}
      <Grid gap="lg" gridTemplateColumns={{ base: '1fr', md: '1fr 1fr' }}>
        <Lane items={step.codemod} title="The codemod" who="codemod" />
        <Lane items={step.you} title="Agent/you" who="you" />
      </Grid>
    </>
  )
}

const lane = css({
  borderTopStyle: 'solid',
  borderTopWidth: '3px',
  '&[data-who=codemod]': { borderTopColor: 'success.text.100' },
  '&[data-who=you]': { borderTopColor: 'info.text.100' },
})

function Lane(props: { who: Who; title: string; items: string[] }) {
  return (
    <cerberus.div className={lane} data-who={props.who} pt="0.625rem">
      <cerberus.p
        color="page.text.initial"
        fontSize="0.8125rem"
        fontWeight="600"
        pb="xs"
      >
        {props.title}
      </cerberus.p>
      <Stack
        as="ul"
        color="page.text.200"
        fontSize="sm"
        gap="sm"
        lineHeight="1.5"
      >
        {props.items.map((item) => (
          <li key={item}>
            <Inline>{item}</Inline>
          </li>
        ))}
      </Stack>
    </cerberus.div>
  )
}
