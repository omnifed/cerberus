/**
 * The types and props the migration skill names
 * (`packages/codemod/skills/cerberus-v2-migration/references/v2-facts.md`), as
 * code: an agent uses them without looking, so they must compile.
 */
import {
  Collapsible,
  Field,
  RadioGroup,
  Select,
  createSelectCollection,
  Tag,
  useCollapsible,
  type DialogProps,
  type DialogRootProps,
  type FilledTagProps,
  type GradientTagProps,
  type RadioGroupRootProps,
  type RadioProps,
  type TagProps,
} from '@cerberus-design/react'
import type {
  ButtonVariant,
  DialogVariant,
  TagVariant,
} from 'styled-system/recipes'
import type {
  ConditionalValue,
  HTMLStyledProps,
  JsxStyleProps,
  PropertyValueMap,
  SystemProperties,
  SystemStyleObject,
} from 'styled-system/types'

// The recipe's own values can be a key, a child or an index
export const plain: Record<
  NonNullable<ButtonVariant['size']>,
  TagVariant['palette'] | DialogVariant['size']
> | null = null

export const root: Pick<
  DialogRootProps,
  'open' | 'onOpenChange' | 'size' | 'lazyMount' | 'unmountOnExit'
> = { open: true, size: 'sm', lazyMount: true, unmountOnExit: true }
// @ts-expect-error: `open` is on the root
export const content: DialogProps = { open: true }

export const shape: FilledTagProps['shape'] = 'pill'
// @ts-expect-error: a union of three tags
export type Shape = TagProps['shape']

/** A wrapper around a gradient tag. */
export const Gradient = (props: GradientTagProps) => (
  <Tag gradient="charon-light" {...props} />
)

export const radio: Pick<RadioProps, 'size'> = {}
export const group: Pick<RadioGroupRootProps, 'orientation' | 'size'> = {}

export const style: {
  color?: SystemProperties['color']
  value?: PropertyValueMap['color']
  css?: SystemStyleObject
  jsx?: JsxStyleProps
  either?: ConditionalValue<string>
  div?: HTMLStyledProps<'div'>
} = {}

export const collection = createSelectCollection([
  { label: 'All', value: 'all' },
])
export function Parts() {
  const collapsible = useCollapsible()
  return (
    <>
      <Field.Root ids={{ control: 'email', helperText: 'email:help' }}>
        <Field.Label srOnly>Email</Field.Label>
      </Field.Root>
      <Select collection={collection} defaultValue={['all']} />
      <RadioGroup.Root onValueChange={({ value }) => value}>
        <RadioGroup.Item value="a">A</RadioGroup.Item>
      </RadioGroup.Root>
      <Collapsible.RootProvider value={collapsible}>x</Collapsible.RootProvider>
    </>
  )
}
