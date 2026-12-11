import { describe, test, expect } from 'bun:test'
import { slotRecipes } from '@cerberus/panda-preset'

describe('datePicker recipe', () => {
  const { datePicker } = slotRecipes

  test('should be exported', () => {
    expect(datePicker).toBeDefined()
  })

  test('should have a base style', () => {
    expect(datePicker.base?.control).toMatchObject({
      alignItems: 'center',
      display: 'flex',
      border: '1px solid',
      borderColor: 'action.border.100',
      gap: 'xs',
      h: '2.5rem',
      position: 'relative',
      paddingInlineStart: 'xs',
      paddingInlineEnd: 'md',
      rounded: 'md',
      w: '9.25rem',
      '&:is([data-range])': {
        _before: {
          bgColor: 'page.border.initial',
          content: '""',
          h: '1.5rem',
          position: 'absolute',
          right: '48%',
          top: '50%',
          transform: 'translate(50%, -50%)',
          w: '1px',
          zIndex: 'decorator',
        },
        w: '17.5rem',
      },
    })
  })

  test('should have an input style', () => {
    expect(datePicker.base?.input).toMatchObject({
      bgColor: 'page.surface.initial',
      paddingInlineStart: 'xl',
      rounded: 'inherit',
      textStyle: 'body-sm',
      textTransform: 'uppercase',
      w: 'full',
      zIndex: 'base',
    })
  })

  // A bare `DatePicker.Input` (no `DatePicker.Control`) must stay in the
  // flow: an absolute input would cover its nearest positioned ancestor.
  test('should only position the input inside a control', () => {
    const input = datePicker.base?.input as Record<string, unknown>
    expect(input.position).toBeUndefined()
    expect(input.inset).toBeUndefined()
    expect(input.top).toBeUndefined()
    expect(
      input['[data-scope=date-picker][data-part=control] > &'],
    ).toMatchObject({
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
      '&:is([data-range-input])': { right: 'initial', w: '1/2' },
      '&:is([data-range-end-input])': { left: 'initial', right: 0 },
    })
  })

  test('should have a trigger style', () => {
    expect(datePicker.base?.trigger).toMatchObject({
      zIndex: '1',
    })
  })

  test('should have a content style', () => {
    expect(datePicker.base?.content).toMatchObject({
      '--date-picker-z-index': 'zIndex.popover',
      bgColor: 'page.surface.100',
      border: '1px solid',
      borderColor: 'action.border.100',
      overflow: 'hidden',
      pos: 'relative',
      rounded: 'sm',
      shadow: 'md',
      w: '19.25rem',
      zIndex: 'calc(var(--date-picker-z-index) + var(--layer-index, 0))',
    })
  })

  test('should have a content style with animationStyles', () => {
    const content = datePicker.base?.content as { [key: string]: unknown }
    expect(content._open).toMatchObject({
      animationStyle: 'slide-fade-in',
      animationDuration: 'fast',
    })
  })

  test('should have a content style with animationStyles', () => {
    const content = datePicker.base?.content as { [key: string]: unknown }
    expect(content._closed).toMatchObject({
      animationStyle: 'slide-fade-out',
      animationDuration: 'faster',
    })
  })

  test('should have a viewControl style', () => {
    expect(datePicker.base?.viewControl).toMatchObject({
      alignItems: 'center',
      border: '1px solid',
      borderColor: 'page.border.initial',
      display: 'flex',
      justifyContent: 'space-between',
      paddingBlock: 'xs',
      paddingInline: 'xs',
      w: 'full',
    })
  })

  test('should have a table style', () => {
    expect(datePicker.base?.table).toMatchObject({
      minH: '16.13rem',
      w: 'full',
    })
  })

  test('should have a tableHeader style', () => {
    expect(datePicker.base?.tableHeader).toMatchObject({
      borderTopLeftRadius: 'sm',
      borderTopRightRadius: 'sm',
      h: '2.69rem',
      textStyle: 'heading-xs',
    })
  })

  test('should have a tableCell style', () => {
    expect(datePicker.base?.tableCell).toMatchObject({
      _selected: {
        '&:has(> [data-range-start])': {
          bgColor: 'page.bg.100',
          borderTopLeftRadius: 'full',
          borderBottomLeftRadius: 'full',
        },
        '&:has(> [data-range-end])': {
          bgColor: 'page.bg.100',
          borderTopRightRadius: 'full',
          borderBottomRightRadius: 'full',
        },
      },
    })
  })

  test('should have a tableCellTrigger style', () => {
    expect(datePicker.base?.tableCellTrigger).toMatchObject({
      alignItems: 'center',
      display: 'inline-flex',
      cursor: 'pointer',
      flexDirection: 'column',
      h: '2.69rem',
      justifyContent: 'center',
    })
  })

  test('should have a tableCellTrigger style', () => {
    expect(datePicker.base?.tableCellTrigger).toMatchObject({
      alignItems: 'center',
      display: 'inline-flex',
      cursor: 'pointer',
      flexDirection: 'column',
      h: '2.69rem',
      justifyContent: 'center',
      position: 'relative',
      textStyle: 'body-sm',
      transitionProperty: 'background-color, color',
      transitionDuration: 'fast',
      rounded: 'full',
      w: 'full',
      zIndex: 1,
      _focusVisible: {
        boxShadow: 'none',
        outline: '3px solid',
        outlineColor: 'action.border.focus',
        outlineOffset: '2px',
      },
      _pastDay: {
        color: 'page.text.100',
        _selected: {
          color: 'action.text.initial',
        },
      },
      _inRange: {
        '&:not([data-selected])': {
          bgColor: 'page.bg.100',
          borderRadius: 0,
          color: 'page.text.initial',
        },
      },
      _today: {
        _after: {
          bgColor: 'page.text.initial',
          bottom: '0.25rem',
          content: '""',
          h: '0.25rem',
          left: '50%',
          position: 'absolute',
          rounded: 'full',
          transform: 'translate(-50%, -50%)',
          w: '0.25rem',
        },
      },
      _hover: {
        '&:not([data-selected], [data-disabled])': {
          bgColor: 'action.bg.hover',
          color: 'action.text.initial',
          _today: {
            _after: {
              bgColor: 'action.text.initial',
            },
          },
        },
      },
    })
  })
})
