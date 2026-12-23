import { css, cx } from '@/styled-system/css'
import { Stack } from '@/styled-system/jsx'
import { cerberus } from '@cerberus-design/react'
import { arrive, card } from './styles'
import { Tick } from './tick'

const CHECKS = [
  { name: 'Formatter', result: 'Prettier' },
  { name: 'Codegen', result: 'panda codegen --clean' },
  { name: 'Type check', result: 'No new errors' },
  { name: 'Codemod again', result: 'clean' },
  { name: 'Your build', result: 'Not checked. Run it yourself.', yours: true },
]

const row = css({
  alignItems: 'center',
  color: 'page.text.initial',
  columnGap: '0.75rem',
  display: 'grid',
  fontSize: '0.9375rem',
  gridTemplateColumns: {
    base: '1.375rem minmax(0, 1fr)',
    md: '1.375rem minmax(0, 1fr) auto',
  },
  minH: '14',
  px: 'md',
  py: 'sm',
})

export function VerifyStage() {
  return (
    <Stack as="ul" className={arrive} gap="sm">
      {CHECKS.map((check) => (
        <li className={cx(card, row)} key={check.name}>
          <Tick state={check.yours ? 'yours' : 'done'} />
          <span>{check.name}</span>
          <cerberus.span
            color="page.text.200"
            fontSize="0.8125rem"
            gridColumn={{ base: '2', md: 'auto' }}
          >
            {check.result}
          </cerberus.span>
        </li>
      ))}
    </Stack>
  )
}
