import { describe, test, expect } from 'bun:test'
import { focusStates, slotRecipes } from '@cerberus/panda-preset'

describe('accordion recipe', () => {
  const { accordion } = slotRecipes

  test('should be exported', () => {
    expect(accordion).toBeDefined()
  })

  test('should have a base style', () => {
    expect(accordion.base?.root).toEqual({
      display: 'flex',
      flexDirection: 'column',
      w: 'full',
    })
  })

  test('should set the per-size text styles in the size variants, not base conditions', () => {
    // The `_smSize`/`_lgSize` root conditions moved into `variants.size`
    // (asserted below) so `size` set on Root reaches every part
    expect(accordion.base?.root).not.toHaveProperty('_smSize')
    expect(accordion.base?.root).not.toHaveProperty('_lgSize')
  })

  test('should have an item style', () => {
    expect(accordion.base?.item).toMatchObject({
      borderBlockEnd: '2px solid',
      borderColor: 'page.border.initial',
      paddingBlock: 'var(--accordion-item-padding)',
      _lastOfType: {
        borderBlockEnd: 'none',
      },
    })
  })

  test('should have an itemTrigger style', () => {
    expect(accordion.base?.itemTrigger).toMatchObject({
      alignItems: 'center',
      cursor: 'pointer',
      color: 'page.text.initial',
      display: 'flex',
      px: 'var(--accordion-item-trigger-padding)',
      py: 'sm',
      rounded: 'var(--accordion-item-trigger-radii)',
      transitionProperty: 'background-color',
      transitionDuration: 'fast',
      w: 'full',
      ...focusStates,
      _hover: {
        bgColor: 'action.ghost.hover',
      },
      _startIndicator: {
        gap: 'md',
        justifyContent: 'flex-start',
      },
      _endIndicator: {
        justifyContent: 'space-between',
      },
    })
  })

  test('should have an itemContent style', () => {
    expect(accordion.base?.itemContent).toMatchObject({
      color: 'page.text.initial',
      overflow: 'hidden',
      px: 'var(--accordion-item-trigger-padding)',
      _motionSafe: {
        animationDuration: 'fast',
        animationFillMode: 'forwards',
        transitionProperty: 'padding',
        transitionDuration: 'fast',
        _open: {
          animationName: 'expandHeight, fadeIn',
        },
        _closed: {
          animationName: 'collapseHeight, fadeOut',
        },
      },
    })
  })

  test('should have an itemIndicator style', () => {
    expect(accordion.base?.itemIndicator).toMatchObject({
      _motionSafe: {
        transitionProperty: 'transform',
        transitionDuration: 'fast',
      },
      _open: {
        transform: 'rotate(180deg)',
      },
      _closed: {
        transform: 'rotate(0deg)',
      },
    })
  })

  test('should have a size variant for itemTrigger with lg', () => {
    expect(accordion.variants).toMatchObject({
      size: {
        sm: {
          root: {
            '--accordion-item-padding': '{spacing.xs}',
            '--accordion-item-trigger-padding': '{spacing.sm}',
            '--accordion-item-trigger-radii': '{radii.lg}',
            '& :is([data-part=item-trigger])': { textStyle: 'heading-xs' },
            '& :is([data-part=item-content])': { textStyle: 'body-sm' },
            '& :is(svg[data-part=item-indicator], [data-part=item-indicator] > svg)':
              {
                h: '4',
                w: '4',
              },
          },
        },
        lg: {
          root: {
            '--accordion-item-padding': '{spacing.sm}',
            '--accordion-item-trigger-padding': '{spacing.md}',
            '--accordion-item-trigger-radii': '{radii.md}',
            '& :is([data-part=item-trigger])': { textStyle: 'heading-sm' },
            '& :is([data-part=item-content])': { textStyle: 'body-md' },
            '& :is(svg[data-part=item-indicator], [data-part=item-indicator] > svg)':
              {
                h: '6',
                w: '6',
              },
          },
        },
      },
    })
  })

  test('should have a default variant size', () => {
    const defaultVariants = accordion.defaultVariants as { size: string }
    expect(defaultVariants.size).toBe('lg')
  })
})
