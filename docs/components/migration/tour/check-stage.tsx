import { css, cx } from '@/styled-system/css'
import { Stack } from '@/styled-system/jsx'
import { ChevronDown } from '@carbon/icons-react'
import { cerberus } from '@cerberus-design/react'
import { Inline } from '../inline'
import { arrive, card } from './styles'
import { Tick } from './tick'

const summary = css({
  alignItems: 'center',
  color: 'page.text.initial',
  cursor: 'pointer',
  display: 'grid',
  fontSize: '0.9375rem',
  gap: '0.75rem',
  gridTemplateColumns: '1.375rem auto minmax(0, 1fr) 1rem',
  listStyle: 'none',
  minH: '14',
  px: 'md',
  py: 'sm',
  rounded: 'xl',
  '&::-webkit-details-marker': { display: 'none' },
  _focusVisible: {
    outline: '3px solid',
    outlineColor: 'action.border.focus',
    outlineOffset: '-3px',
  },
  '&:is([open] > summary) > svg:last-child': { rotate: '180deg' },
})

/** What the codemod looks at before it touches anything. */
export function CheckStage(props: { files: number }) {
  const checks = [
    {
      name: 'Git tree',
      value: 'No uncommitted changes',
      more: 'If it isn’t clean, the codemod stops. Commit or stash first, so you can review its changes and undo them.',
    },
    {
      name: 'Cerberus',
      value: '1.9.0',
      more: 'On an earlier v1, upgrade to 1.9 first. It warns you, but doesn’t stop.',
    },
    {
      name: 'Panda config',
      value: 'panda.config.ts',
      more: 'It finds the config from your app’s root. In a monorepo, run it in the app’s folder.',
    },
    {
      name: 'Files to read',
      value: `${props.files} files`,
      more: 'It follows your `.gitignore` and skips `node_modules`, `styled-system` and build folders.',
    },
  ]

  return (
    <Stack className={arrive} gap="sm">
      {checks.map((check) => (
        <details className={cx(card)} key={check.name}>
          <summary className={summary}>
            <Tick />
            <cerberus.span whiteSpace="nowrap">{check.name}</cerberus.span>
            <cerberus.span
              color="page.text.200"
              fontSize="0.8125rem"
              textAlign="end"
            >
              {check.value}
            </cerberus.span>
            <ChevronDown />
          </summary>
          <cerberus.p
            color="page.text.200"
            fontSize="sm"
            lineHeight="1.55"
            pb="0.875rem"
            pe="md"
            ps="3.125rem"
          >
            <Inline>{check.more}</Inline>
          </cerberus.p>
        </details>
      ))}
    </Stack>
  )
}
