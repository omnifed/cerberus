import { describeDXContract } from '@/test-utils/dx-harness'
import { render } from '@/test-utils/render'
import { Steps, type StepsRootProps } from '@cerberus-design/react/steps'
import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, mock, test } from 'bun:test'

describeDXContract({
  name: 'Steps',
  Root: Steps.Root,
  defaultRootProps: { count: 2 },
  primitiveTestNode: (
    <Steps.List>
      <Steps.Item index={0} data-testid="primitive-content" />
    </Steps.List>
  ),
  abstractions: [
    {
      name: 'Steps.ItemGroup',
      Component: Steps.ItemGroup,
      defaultProps: { index: 0 },
      children: 'Content body',
      PartToPatch: Steps.Trigger,
      PartToReplace: Steps.Indicator,
    },
  ],
})

describe('Steps', () => {
  afterEach(cleanup)

  function setup(props: Partial<StepsRootProps> = {}) {
    render(
      <Steps count={2} {...props}>
        <Steps.List>
          <Steps.ItemGroup index={0} description="Your name">
            Account
          </Steps.ItemGroup>
          <Steps.ItemGroup index={1}>Billing</Steps.ItemGroup>
        </Steps.List>
        <Steps.Content index={0}>First panel</Steps.Content>
        <Steps.Content index={1}>Second panel</Steps.Content>
        <Steps.CompletedContent>All done</Steps.CompletedContent>
        <Steps.PrevTrigger>Back</Steps.PrevTrigger>
        <Steps.NextTrigger>Next</Steps.NextTrigger>
      </Steps>,
    )
    return userEvent.setup()
  }

  const step = (name: RegExp) => screen.getByRole('tab', { name })

  test('shows the number and only the current panel', () => {
    setup()
    expect(step(/Account/)).toHaveAttribute('aria-current', 'step')
    expect(step(/Billing/)).toHaveTextContent('2Billing')
    expect(screen.getByText('First panel')).toBeVisible()
    expect(screen.getByText('Second panel')).not.toBeVisible()
  })

  test('marks a finished step with a check and says so', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Next' }))

    const account = step(/Account \(completed\)/)
    expect(account.querySelector('[data-part=indicator] svg')).not.toBeNull()
    expect(step(/Billing/)).not.toHaveTextContent('completed')
  })

  test('uses a custom completed label', () => {
    render(
      <Steps count={1} defaultStep={1}>
        <Steps.List>
          <Steps.ItemGroup index={0} completedLabel="listo">
            Cuenta
          </Steps.ItemGroup>
        </Steps.List>
      </Steps>,
    )
    expect(step(/Cuenta \(listo\)/)).toBeInTheDocument()
  })

  test('shows the completed content after the last step', async () => {
    const onStepComplete = mock()
    const user = setup({ defaultStep: 1, onStepComplete })
    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByText('All done')).toBeVisible()
    expect(onStepComplete).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  })

  test('opens a step from the list by mouse and keyboard', async () => {
    const user = setup()
    await user.click(step(/Billing/))
    expect(screen.getByText('Second panel')).toBeVisible()

    step(/Account/).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByText('First panel')).toBeVisible()
  })

  test('linear steps only move with the triggers', async () => {
    const user = setup({ linear: true })
    await user.click(step(/Billing/))
    expect(screen.getByText('First panel')).toBeVisible()
    expect(step(/Billing/)).toHaveAttribute('tabindex', '-1')

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Second panel')).toBeVisible()
  })

  test('puts a separator after every step but the last', () => {
    setup()
    expect(
      document.querySelectorAll('[data-scope=steps][data-part=separator]'),
    ).toHaveLength(1)
  })

  test('renders the description inside the trigger', () => {
    setup()
    expect(step(/Your name/)).toBeInTheDocument()
  })
})
