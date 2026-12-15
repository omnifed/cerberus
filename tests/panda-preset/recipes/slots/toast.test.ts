import { describe, test, expect } from 'bun:test'
import { focusStates, slotRecipes } from '@cerberus/panda-preset'

describe('toast recipe', () => {
  const { toast } = slotRecipes

  test('should be exported', () => {
    expect(toast).toBeDefined()
  })

  test('should have a jsx slot for each anatomy', () => {
    expect(toast.jsx).toEqual([
      'Notification',
      'Notification.Root',
      'Notification.Icon',
      'Notification.Title',
      'Notification.Description',
      'Notification.CloseTrigger',
      'Notification.ActionTrigger',
      'Notification.Center',
      'NotificationCenter',
      'NotificationRoot',
      'NotificationHeading',
      'NotificationDescription',
      'NotificationCloseTrigger',
      'NotificationActionTrigger',
      'NotificationParts.Root',
      'NotificationParts.Heading',
      'NotificationParts.Description',
      'NotificationParts.CloseTrigger',
      'NotificationParts.ActionTrigger',
    ])
  })

  test('should have a base.root style', () => {
    expect(toast.base?.root).toMatchObject({
      alignItems: 'center',
      display: 'flex',
      gap: 'md',
      h: 'var(--height)',
      minW: '23rem',
      opacity: 'var(--opacity)',
      overflowWrap: 'anywhere',
      paddingInlineEnd: 'xs',
      position: 'relative',
      rounded: 'sm',
      scale: 'var(--scale)',
      shadow: 'md',
      translate: 'var(--x) var(--y) 0',
      willChange: 'translate, opacity, scale',
      zIndex: 'var(--z-index)',
      transitionDuration: 'slow',
      transitionProperty: 'translate, scale, opacity, height',
      transitionTimingFunction: 'default',
      userSelect: 'none',
      _subtleEmphasis: {
        bgColor: 'page.surface.200',
        borderLeft: '3px solid',
        borderLeftColor: 'colorPalette.border.initial',
        color: 'page.text.initial',
        _page: {
          colorPalette: 'action',
        },
      },
      _highEmphasis: {
        bgColor: 'colorPalette.surface.200',
        color: 'colorPalette.text.200',
        _page: {
          colorPalette: 'page',
        },
      },
    })
  })

  test('should have a base.icon style', () => {
    expect(toast.base?.icon).toMatchObject({
      paddingInlineStart: 'md',
      _subtleEmphasis: {
        color: 'colorPalette.text.100',
      },
      _highEmphasis: {
        color: 'colorPalette.text.200',
      },
    })
  })

  test('should have a base.title style', () => {
    expect(toast.base?.title).toMatchObject({
      color: 'inherit',
      textStyle: 'heading-2xs',
    })
  })

  test('should have a base.description style', () => {
    expect(toast.base?.description).toMatchObject({
      color: 'inherit',
      textStyle: 'body-sm',
      '& :is(a)': {
        rounded: 'sm',
        textStyle: 'link',
        _focusVisible: focusStates._focusVisible,
      },
    })
  })

  test('should have a base.actionTrigger style', () => {
    expect(toast.base?.actionTrigger).toMatchObject({
      marginBlockStart: 'xs',
    })
  })

  test('should have a base.closeTrigger style', () => {
    expect(toast.base?.closeTrigger).toMatchObject({
      ...expect.any(Object),
      bgColor: 'transparent',
      color: 'inherit',
      _hover: {
        bgColor: 'colorPalette.ghost.hover',
        color: 'colorPalette.text.100',
      },
    })
  })
})
