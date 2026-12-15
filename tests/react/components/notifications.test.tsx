import { afterEach, describe, expect, test } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
import {
  CerberusProvider,
  createToaster,
  Notification,
  NotificationCenter,
  NotificationDescription,
  NotificationHeading,
  NotificationParts,
  NotificationRoot,
} from '@cerberus-design/react'
import { makeConfig } from '@/utils'

describe('Notification', () => {
  const config = makeConfig()
  const testToaster = createToaster({ placement: 'top-end' })

  afterEach(() => testToaster.remove())

  function show(type = 'info') {
    testToaster.create({ type, title: 'Saved', description: 'All good.' })
  }

  test('renders a toast with the toast recipe classes', async () => {
    render(
      <CerberusProvider config={config}>
        <NotificationCenter toaster={testToaster} />
      </CerberusProvider>,
    )
    show()
    const title = await screen.findByText('Saved')
    expect(title.className).toContain('toast__title')
    const root = title.closest('[data-part="root"]')
    expect(root?.className).toContain('toast__root')
    expect(root?.getAttribute('data-emphasis')).toBe('high')
    expect(root?.querySelector('[data-part="icon"]')?.className).toContain(
      'toast__icon',
    )
  })

  test('unstyled removes the recipe classes from every part', async () => {
    render(
      <CerberusProvider config={config}>
        <NotificationCenter toaster={testToaster} unstyled />
      </CerberusProvider>,
    )
    show()
    const title = await screen.findByText('Saved')
    const root = title.closest('[data-part="root"]') as HTMLElement
    expect(root.className).not.toContain('toast__')
    expect(title.className).not.toContain('toast__')
    expect(screen.getByText('All good.').className).not.toContain('toast__')
    expect(
      root.querySelector('[data-part="icon"]')?.className ?? '',
    ).not.toContain('toast__')
  })

  test('part children patch that part in every toast', async () => {
    render(
      <CerberusProvider config={config}>
        <NotificationCenter toaster={testToaster}>
          <Notification.Title data-testid="title" unstyled />
          <Notification.Root data-testid="root" />
        </NotificationCenter>
      </CerberusProvider>,
    )
    show()
    show('success')
    await waitFor(() => expect(screen.getAllByTestId('title')).toHaveLength(2))
    for (const title of screen.getAllByTestId('title')) {
      expect(title.className).not.toContain('toast__title')
    }
    expect(screen.getAllByTestId('root')).toHaveLength(2)
    expect(screen.getAllByText('All good.')[0].className).toContain(
      'toast__description',
    )
  })

  test('the v1 names are aliases of the parts', () => {
    expect(NotificationRoot).toBe(Notification.Root)
    expect(NotificationHeading).toBe(Notification.Title)
    expect(NotificationDescription).toBe(Notification.Description)
    expect(NotificationParts.Heading).toBe(Notification.Title)
    expect(NotificationParts.CloseTrigger).toBe(Notification.CloseTrigger)
    expect(Notification.Center).toBe(NotificationCenter)
  })
})
