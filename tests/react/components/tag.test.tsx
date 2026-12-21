import { afterEach, describe, test, expect, jest } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import {
  CerberusProvider,
  Tag,
  FilledTag,
  GradientTag,
  ClosableTag,
  ClosableTagRoot,
  type TagProps,
  type FilledTagProps,
  type GradientTagProps,
  type ClosableTagProps,
  type TagRootProps,
  type TagGradientProps,
  type TagClosableRootProps,
} from '@cerberus-design/react'
import * as CerberusReact from '@cerberus-design/react'
import { Tag as TagSubpath } from '@cerberus-design/react/tag'
import { makeConfig, user } from '@/utils'
import {
  closableTag as closableTagRecipe,
  gradientTag as gradientTagRecipe,
  tag as tagRecipe,
} from 'styled-system/recipes'

describe('Tag', () => {
  afterEach(cleanup)

  const config = makeConfig()

  function renderTag(props: TagProps) {
    render(
      <CerberusProvider config={config}>
        <Tag data-testid="tag" {...props}>
          it works
        </Tag>
      </CerberusProvider>,
    )
    return screen.getByTestId('tag')
  }

  function expectTagAttributes(el: HTMLElement) {
    expect(el.tagName).toBe('SPAN')
    expect(el).toHaveAttribute('data-scope', 'tag')
    expect(el).toHaveAttribute('data-part', 'root')
  }

  describe('filled (default)', () => {
    test('renders a span with the tag recipe defaults and a page palette', () => {
      const tag = renderTag({})
      expectTagAttributes(tag)
      expect(tag).toHaveAttribute('data-palette', 'page')
      expect(tag.className).toBe(
        'cerberus-tag cerberus-tag--palette_page cerberus-tag--shape_pill cerberus-tag--usage_filled',
      )
      expect(tag).toHaveTextContent('it works')
    })

    test('does not render an action palette', () => {
      expect(renderTag({})).not.toHaveClass('cerberus-tag--palette_action')
    })

    test('renders a palette as a class and data-palette', () => {
      const tag = renderTag({ palette: 'danger' })
      expect(tag).toHaveClass('cerberus-tag--palette_danger')
      expect(tag).toHaveAttribute('data-palette', 'danger')
    })

    // #2921: filled and outlined tags have the secondaryAction palette again.
    // The recipe prints a class for any value, so check the packaged design
    // system has the variant (and so its CSS) too.
    test('the packaged tag recipe has the secondaryAction palette', () => {
      expect(tagRecipe.variantMap.palette).toContain('secondaryAction')
    })

    test('renders a filled secondaryAction palette', () => {
      const tag = renderTag({ palette: 'secondaryAction' })
      expect(tag).toHaveAttribute('data-palette', 'secondaryAction')
      expect(tag.className).toBe(
        'cerberus-tag cerberus-tag--palette_secondaryAction cerberus-tag--shape_pill cerberus-tag--usage_filled',
      )
    })

    test('renders an outlined secondaryAction palette', () => {
      const tag = renderTag({ palette: 'secondaryAction', usage: 'outlined' })
      expect(tag).toHaveAttribute('data-palette', 'secondaryAction')
      expect(tag).toHaveClass(
        'cerberus-tag',
        'cerberus-tag--palette_secondaryAction',
        'cerberus-tag--usage_outlined',
      )
      expect(tag).not.toHaveClass('cerberus-closable-tag')
    })

    test('lets an explicit data-palette win over the palette', () => {
      const tag = renderTag({
        palette: 'success',
        'data-palette': 'info',
      } as TagProps)
      expect(tag).toHaveAttribute('data-palette', 'info')
      expect(tag).toHaveClass('cerberus-tag--palette_success')
    })

    test.each<[string, FilledTagProps]>([
      ['usage_outlined', { usage: 'outlined' }],
      ['usage_filled', { usage: 'filled' }],
      ['shape_pill', { shape: 'pill' }],
      ['shape_square', { shape: 'square' }],
    ])('renders the %s variant', (variant, props) => {
      expect(renderTag(props)).toHaveClass(`cerberus-tag--${variant}`)
    })

    test('renders filled when onClick is undefined', () => {
      const tag = renderTag({ onClick: undefined })
      expect(tag).toHaveClass('cerberus-tag')
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    test('allows factory style props', () => {
      render(
        <Tag data-testid="tag" bgColor="black" css={{ mb: 0 }}>
          it works
        </Tag>,
      )
      expect(screen.getByTestId('tag')).toHaveClass('cerberus-bg-c_black')
      expect(screen.getByTestId('tag')).toHaveClass('cerberus-mb_0')
    })

    test('allows factory asChild props', () => {
      render(
        <Tag asChild>
          <button>test</button>
        </Tag>,
      )
      expect(screen.getByRole('button', { name: 'test' })).toHaveClass(
        'cerberus-tag',
      )
    })
  })

  describe('gradient', () => {
    test('renders a span with the gradientTag recipe and no data-palette', () => {
      const tag = renderTag({ gradient: 'nyx-light' })
      expectTagAttributes(tag)
      expect(tag).not.toHaveAttribute('data-palette')
      expect(tag.className).toBe(
        'cerberus-grad-tag cerberus-grad-tag--gradient_nyx-light cerberus-grad-tag--shape_pill',
      )
    })

    test('renders the outlined compound variant', () => {
      const tag = renderTag({ gradient: 'nyx-dark', usage: 'outlined' })
      expect(tag).toHaveClass(
        'cerberus-grad-tag--usage_outlined',
        'cerberus-grad-tag--compound__gradient_nyx-dark__usage_outlined',
      )
    })
  })

  describe('closable', () => {
    test('renders a span with the closableTag recipe when onClick is set', () => {
      const tag = renderTag({ onClick: jest.fn() })
      expectTagAttributes(tag)
      expect(tag).not.toHaveAttribute('data-palette')
      expect(tag.className).toBe(
        'cerberus-closable-tag cerberus-closable-tag--palette_secondaryAction cerberus-closable-tag--usage_filled cerberus-closable-tag--compound__palette_secondaryAction__usage_filled',
      )
    })

    test('renders a labelled close button that calls onClick', async () => {
      const onClick = jest.fn()
      renderTag({ onClick })
      const close = screen.getByRole('button', { name: 'Close tag' })
      expect(close.tagName).toBe('BUTTON')
      expect(close).toHaveAttribute('data-scope', 'icon-button')
      expect(close).toHaveAttribute('data-part', 'root')
      expect(close).toHaveClass(
        'cerberus-icon-btn',
        'cerberus-icon-btn--palette_action',
        'cerberus-icon-btn--size_sm',
        'cerberus-icon-btn--usage_ghost',
      )
      expect(close).toBeEnabled()
      await user.click(close)
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    // The Figma's close button: action on secondaryAction and page tags,
    // danger on danger tags (#2929)
    test.each<[ClosableTagProps['palette'], string]>([
      [undefined, 'action'],
      ['secondaryAction', 'action'],
      ['page', 'action'],
      ['danger', 'danger'],
    ])('a %s closable tag has an %s close button', (palette, button) => {
      const tag = renderTag({ onClick: jest.fn(), palette })
      if (palette) {
        expect(tag).toHaveAttribute('data-palette', palette)
        expect(tag).toHaveClass(`cerberus-closable-tag--palette_${palette}`)
      }
      expect(screen.getByRole('button', { name: 'Close tag' })).toHaveClass(
        `cerberus-icon-btn--palette_${button}`,
      )
    })

    // The Figma skeleton: the global aria-busy skeleton bar in place of the
    // label, and no close button (#2929)
    test('pending shows the skeleton bar and no close button', () => {
      const tag = renderTag({ onClick: jest.fn(), pending: true })
      expect(tag).toHaveAttribute('data-pending', 'true')
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      const bar = tag.querySelector('[data-part="skeleton"]')
      expect(bar).toHaveAttribute('aria-busy', 'true')
      expect(bar).toHaveTextContent('it works')
    })

    test('is not pending unless pending is set', () => {
      expect(renderTag({ onClick: jest.fn() })).not.toHaveAttribute(
        'data-pending',
      )
    })

    // The close button fills the tag's inner height, so it can't cross the
    // tag's border
    test('the close button fits inside the tag', () => {
      renderTag({ onClick: jest.fn() })
      expect(screen.getByRole('button', { name: 'Close tag' })).toHaveClass(
        'cerberus-h_full',
        'cerberus-w_auto',
        'cerberus-asp_square',
      )
    })

    test('Tag.Closable renders the same as Tag with onClick', () => {
      render(
        <CerberusProvider config={config}>
          <Tag.Closable data-testid="closable" onClick={jest.fn()}>
            it works
          </Tag.Closable>
        </CerberusProvider>,
      )
      const tag = screen.getByTestId('closable')
      expectTagAttributes(tag)
      expect(tag).toHaveClass('cerberus-closable-tag')
      expect(
        screen.getByRole('button', { name: 'Close tag' }),
      ).toBeInTheDocument()
    })
  })

  // #2929: every palette a Tag type takes renders a palette class of the
  // recipe that styles it, and the packaged recipe has that variant (the
  // runtime recipe prints a class for any value, so check both)
  describe('palettes', () => {
    const FILLED = [
      'page',
      'info',
      'success',
      'warning',
      'danger',
      'secondaryAction',
    ] as const satisfies NonNullable<FilledTagProps['palette']>[]
    const CLOSABLE = [
      'secondaryAction',
      'page',
      'danger',
    ] as const satisfies NonNullable<ClosableTagProps['palette']>[]
    const USAGES = ['filled', 'outlined'] as const

    test.each(
      FILLED.flatMap((palette) => USAGES.map((usage) => [palette, usage])),
    )('a filled tag renders %s %s', (palette, usage) => {
      const tag = renderTag({ palette, usage } as FilledTagProps)
      expect(tag).toHaveClass(
        'cerberus-tag',
        `cerberus-tag--palette_${palette}`,
        `cerberus-tag--usage_${usage}`,
      )
      expect(tagRecipe.variantMap.palette).toContain(palette)
    })

    test.each(
      CLOSABLE.flatMap((palette) => USAGES.map((usage) => [palette, usage])),
    )('a closable tag renders %s %s', (palette, usage) => {
      const tag = renderTag({
        palette,
        usage,
        onClick: jest.fn(),
      } as ClosableTagProps)
      expect(tag).toHaveClass(
        'cerberus-closable-tag',
        `cerberus-closable-tag--palette_${palette}`,
        `cerberus-closable-tag--usage_${usage}`,
        `cerberus-closable-tag--compound__palette_${palette}__usage_${usage}`,
      )
      expect(closableTagRecipe.variantMap.palette).toContain(palette)
    })

    test.each(gradientTagRecipe.variantMap.gradient)(
      'a gradient tag renders %s',
      (gradient) => {
        const tag = renderTag({
          gradient,
        } as GradientTagProps)
        expect(tag).toHaveClass(`cerberus-grad-tag--gradient_${gradient}`)
      },
    )

    test('no packaged Tag recipe has the action palette', () => {
      expect(tagRecipe.variantMap.palette).not.toContain('action')
      expect(closableTagRecipe.variantMap.palette).not.toContain('action')
    })
  })

  describe('parts', () => {
    test('Tag.Root renders the tag recipe', () => {
      render(<Tag.Root data-testid="root" palette="info" />)
      const root = screen.getByTestId('root')
      expectTagAttributes(root)
      // The part itself sets no data-palette; <Tag> does
      expect(root).not.toHaveAttribute('data-palette')
      expect(root.className).toBe(
        'cerberus-tag cerberus-tag--palette_info cerberus-tag--shape_pill cerberus-tag--usage_filled',
      )
    })

    test('Tag.Gradient renders the gradientTag recipe', () => {
      render(<Tag.Gradient data-testid="gradient" gradient="styx-light" />)
      const gradient = screen.getByTestId('gradient')
      expectTagAttributes(gradient)
      expect(gradient.className).toBe(
        'cerberus-grad-tag cerberus-grad-tag--gradient_styx-light cerberus-grad-tag--shape_pill',
      )
    })

    test('Tag.ClosableRoot renders the closableTag recipe without a button', () => {
      render(<Tag.ClosableRoot data-testid="closable" palette="danger" />)
      const closable = screen.getByTestId('closable')
      expectTagAttributes(closable)
      expect(closable.className).toBe(
        'cerberus-closable-tag cerberus-closable-tag--palette_danger cerberus-closable-tag--usage_filled cerberus-closable-tag--compound__palette_danger__usage_filled',
      )
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    test('the compound exposes every part and abstraction', () => {
      expect(Tag.El).toBe(Tag)
      expect(Object.keys(Tag).sort()).toEqual(
        ['Closable', 'ClosableRoot', 'El', 'Gradient', 'Root'].sort(),
      )
    })
  })

  describe('exports', () => {
    test('v1 names alias the parts and abstractions', () => {
      expect(FilledTag).toBe(Tag.Root)
      expect(GradientTag).toBe(Tag.Gradient)
      expect(ClosableTagRoot).toBe(Tag.ClosableRoot)
      expect(ClosableTag).toBe(Tag.Closable)
    })

    test('the subpath exports the same compound', () => {
      expect(TagSubpath).toBe(Tag)
    })

    test('the accidental defaultProps export is gone', () => {
      expect('defaultProps' in CerberusReact).toBe(false)
    })

    test('props types stay assignable', () => {
      const filled: FilledTagProps = { palette: 'danger', usage: 'outlined' }
      const gradient: GradientTagProps = { gradient: 'nyx-light' }
      const closable: ClosableTagProps = { onClick: () => {}, pending: true }
      const parts: [TagRootProps, TagGradientProps, TagClosableRootProps] = [
        { palette: 'info' },
        { gradient: 'styx-dark' },
        { palette: 'danger' },
      ]
      const all: TagProps[] = [filled, gradient, closable]
      expect(all).toHaveLength(3)
      expect(parts).toHaveLength(3)
    })
  })
})
