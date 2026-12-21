import {
  Collapsible,
  Field,
  Fieldset,
  Input,
  PinInput,
  Radio,
  RadioGroup,
  Rating,
  Select,
} from '@cerberus-design/react'
import { Custom } from './custom'

// v1 parts read their own variants and styled only their own slot; a part
// without one got the recipe's default (`withSlotRecipe`,
// `v1.9.0:system/primitive-factory.tsx`). v2 styles every slot from the root.

// v1 rendered fade on the content: CollapsibleRoot (`withNoRecipe`) ignored
// its effect, so it goes and the content's moves up
export const Collapse = () => (
  <Collapsible.Root effect="fade">
    <Collapsible.Content>Content</Collapsible.Content>
  </Collapsible.Root>
)

// v1 rendered expandIn, the default: the root's effect goes
export const CollapseRootOnly = () => (
  <Collapsible.Root>
    <Collapsible.Content>Content</Collapsible.Content>
  </Collapsible.Root>
)

// v1 rendered an lg input (the default): the field recipe's size styles only
// the input, so `Field` and `FieldInputRoot` ignored theirs. `Input` keeps
// its own size in v2, as in v1.
export const Fields = () => (
  <>
    <Field label="Name">
      <Input name="name" />
    </Field>
    <Field label="Code">
      <Input name="code" size="md" />
    </Field>
    <Field.Root size="sm">
      <Field.InputRoot>
        <Field.Input />
      </Field.InputRoot>
    </Field.Root>
  </>
)

// v1 rendered formSection on both: they move up together
export const Legend = () => (
  <Fieldset.Root usage="formSection">
    <Fieldset.Legend>Legend</Fieldset.Legend>
    <Fieldset.HelperText>Help</Fieldset.HelperText>
  </Fieldset.Root>
)

// v1 rendered a formSection legend and a fieldGroup helper text: v2 can't,
// so it's flagged
export const LegendOnly = () => (
  <Fieldset.Root>
    {/* TODO(cerberus-v2): usage moved from <Fieldset.Legend> to <Fieldset.Root> in v2, which gives every part one usage: v1 styled these parts with different ones (or a spread may set it), so pick one. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#variant-props-on-parts [variant-root-conflict] */}
    <Fieldset.Legend usage="formSection">Legend</Fieldset.Legend>
    <Fieldset.HelperText>Help</Fieldset.HelperText>
  </Fieldset.Root>
)

// v1 rendered a formSection legend; another component may render a
// fieldGroup helper text in this fieldset, so it's flagged
export const LegendElsewhere = () => (
  <Fieldset.Root>
    {/* TODO(cerberus-v2): usage moved from <Fieldset.Legend> to <Fieldset.Root> in v2, which gives every part one usage: v1 styled these parts with different ones (or a spread may set it), so pick one. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#variant-props-on-parts [variant-root-conflict] */}
    <Fieldset.Legend usage="formSection">Legend</Fieldset.Legend>
    <Custom />
  </Fieldset.Root>
)

// v1 rendered an md root and md inputs: md moves to the root
export const Pins = () => (
  <PinInput.Root size="md">
    <PinInput.Input index={0} />
    <PinInput.Input index={1} />
  </PinInput.Root>
)

// v1 rendered an lg root (the default) and md inputs: flagged
export const PinsMixed = () => (
  <PinInput.Root>
    {/* TODO(cerberus-v2): size moved from <PinInput.Input> to <PinInput.Root> in v2, which gives every part one size: v1 styled these parts with different ones (or a spread may set it), so pick one. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#variant-props-on-parts [variant-root-conflict] */}
    <PinInput.Input index={0} size="md" />
  </PinInput.Root>
)

// v1 rendered sm radios (the default): the root's size styled no slot of its
// own. Its orientation styled the root, and stays.
export const Radios = () => (
  <RadioGroup.Root orientation="vertical">
    <Radio value="a">A</Radio>
    <RadioGroup.Item value="b">
      <RadioGroup.ItemControl />
      <RadioGroup.ItemText>B</RadioGroup.ItemText>
    </RadioGroup.Item>
  </RadioGroup.Root>
)

// v1 rendered md radios: the parts' size moves up
export const RadioParts = ({ items }: { items: string[] }) => (
  <RadioGroup.Root size="md">
    {items.map((item) => (
      <RadioGroup.Item key={item} value={item}>
        <RadioGroup.ItemControl />
        <RadioGroup.ItemText>{item}</RadioGroup.ItemText>
      </RadioGroup.Item>
    ))}
  </RadioGroup.Root>
)

// v1 rendered warning stars: the item's palette moves up. The root's palette
// and the item's size styled nothing (both style other slots).
export const Stars = () => (
  <Rating.Root palette="warning">
    <Rating.Item index={1} />
  </Rating.Root>
)

// v1 rendered an md root (the default) and md content: the content's size
// moves to the root, where it's the same
export const Picker = ({ collection }: { collection: any }) => (
  <Select.Root collection={collection} size={'md'}>
    <Select.Content>Options</Select.Content>
  </Select.Root>
)

// v1 rendered an md root and lg content: flagged
export const PickerMixed = ({ collection }: { collection: any }) => (
  <Select.Root collection={collection}>
    {/* TODO(cerberus-v2): size moved from <Select.Content> to <Select.Root> in v2, which gives every part one size: v1 styled these parts with different ones (or a spread may set it), so pick one. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#variant-props-on-parts [variant-root-conflict] */}
    <Select.Content size="lg">Options</Select.Content>
  </Select.Root>
)
