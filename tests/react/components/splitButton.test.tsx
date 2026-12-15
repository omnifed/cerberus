import { describe, test, expect } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  Button,
  CerberusProvider,
  Dialog,
  Menu,
  SplitButton,
} from '@cerberus-design/react'
import { makeConfig } from '@/utils'

describe('SplitButton', () => {
  const config = makeConfig()

  test('should render a basic split button', async () => {
    render(
      <CerberusProvider config={config}>
        <SplitButton actionText="action">
          <Menu.Item value="item_1">Item 1</Menu.Item>
          <Menu.Item value="item_2">Item 2</Menu.Item>
        </SplitButton>
      </CerberusProvider>,
    )

    expect(screen.getByText(/action/i)).toBeInTheDocument()
    await userEvent.click(screen.getByText(/action/i))
    await waitFor(() => {
      expect(screen.getByText(/item 1/i)).toBeInTheDocument()
      expect(screen.getByText(/item 2/i)).toBeInTheDocument()
    })
  })

  test('should open the menu when clicking the dropdown arrow', async () => {
    render(
      <CerberusProvider config={config}>
        <SplitButton actionText="action">
          <Menu.Item value="item_1">Item 1</Menu.Item>
          <Menu.Item value="item_2">Item 2</Menu.Item>
        </SplitButton>
      </CerberusProvider>,
    )

    const dropdownButton = screen.getByRole('button', { name: /more options/i })
    expect(dropdownButton).toBeInTheDocument()
    await userEvent.click(dropdownButton)
    await waitFor(() => {
      expect(screen.getByText(/item 1/i)).toBeInTheDocument()
      expect(screen.getByText(/item 2/i)).toBeInTheDocument()
    })
  })

  test('should render with pending state', () => {
    render(
      <CerberusProvider config={config}>
        <SplitButton actionText="action" pending>
          <Menu.Item value="item_1">Item 1</Menu.Item>
          <Menu.Item value="item_2">Item 2</Menu.Item>
        </SplitButton>
      </CerberusProvider>,
    )
    expect(screen.getByRole('button', { name: /action/i })).toBeDisabled()
    // The action is a <Button>, so Button.Icon shows the pending Spinner
    expect(
      document.querySelector(
        '[data-scope="button"][data-part="button-spinner"]',
      ),
    ).not.toBeNull()
    expect(screen.getByRole('button', { name: /more options/i })).toBeDisabled()
  })

  test('should alias Button.SplitButton', () => {
    expect(SplitButton).toBe(Button.SplitButton)
  })

  test('should accept css prop from factory', () => {
    render(
      <CerberusProvider config={config}>
        <SplitButton
          actionText="action"
          css={{ color: 'blue' }}
          data-testid="css-split-button"
        >
          <Menu.Item value="item_1">Item 1</Menu.Item>
          <Menu.Item value="item_2">Item 2</Menu.Item>
        </SplitButton>
      </CerberusProvider>,
    )
    expect(screen.getByTestId('css-split-button')).toBeInTheDocument()
  })

  test('should accept style prop from factory', () => {
    render(
      <CerberusProvider config={config}>
        <SplitButton
          actionText="action"
          style={{ color: 'red' }}
          data-testid="style-split-button"
        >
          <Menu.Item value="item_1">Item 1</Menu.Item>
          <Menu.Item value="item_2">Item 2</Menu.Item>
        </SplitButton>
      </CerberusProvider>,
    )
    expect(screen.getByTestId('style-split-button')).toHaveStyle({
      color: 'red',
    })
  })

  test('should pass unstyled to every part', () => {
    const { container } = render(
      <CerberusProvider config={config}>
        <SplitButton actionText="action" unstyled>
          <Menu.Item value="item_1">Item 1</Menu.Item>
        </SplitButton>
      </CerberusProvider>,
    )
    const group = container.querySelector('[data-scope="button-group"]')
    const action = screen.getByRole('button', { name: /action/i })
    const trigger = screen.getByRole('button', { name: /more options/i })

    expect(group?.getAttribute('class') ?? '').not.toContain('buttonGroup')
    expect(action.getAttribute('class') ?? '').not.toContain('button--')
    expect(trigger.getAttribute('class') ?? '').not.toContain('icon-btn')
  })

  test('should keep recipe styles without unstyled', () => {
    const { container } = render(
      <CerberusProvider config={config}>
        <SplitButton actionText="action">
          <Menu.Item value="item_1">Item 1</Menu.Item>
        </SplitButton>
      </CerberusProvider>,
    )
    const group = container.querySelector('[data-scope="button-group"]')
    const trigger = screen.getByRole('button', { name: /more options/i })

    expect(group?.getAttribute('class')).toContain('buttonGroup')
    expect(trigger.getAttribute('class')).toContain('icon-btn')
  })

  test('should render the menu outside the button group', async () => {
    const { container } = render(
      <CerberusProvider config={config}>
        <SplitButton actionText="action">
          <Menu.Item value="item_1">Item 1</Menu.Item>
        </SplitButton>
      </CerberusProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: /more options/i }))
    const item = await screen.findByText(/item 1/i)
    const group = container.querySelector('[data-scope="button-group"]')

    expect(group?.contains(item)).toBe(false)
  })

  test('should keep the menu inside a Dialog', async () => {
    render(
      <CerberusProvider config={config}>
        <Dialog.Root defaultOpen>
          <Dialog>
            <Dialog.Title>Dialog Title</Dialog.Title>
            <SplitButton actionText="action">
              <Menu.Item value="item_1">Item 1</Menu.Item>
            </SplitButton>
          </Dialog>
        </Dialog.Root>
      </CerberusProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: /more options/i }))
    const item = await screen.findByRole('menuitem', { name: /item 1/i })

    expect(screen.getByRole('dialog').contains(item)).toBe(true)

    await userEvent.click(item)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
