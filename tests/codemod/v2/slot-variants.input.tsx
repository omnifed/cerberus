import {
  CollapsibleContent,
  CollapsibleRoot,
  Field,
  FieldInput,
  FieldInputRoot,
  FieldRoot,
  FieldsetHelperText,
  FieldsetLegend,
  FieldsetRoot,
  Input,
  PinInputInput,
  PinInputRoot,
  Radio,
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemText,
  RadioGroupRoot,
  RatingItem,
  RatingRoot,
  SelectParts,
} from '@cerberus-design/react'
import { Custom } from './custom'

// v1 parts read their own variants and styled only their own slot; a part
// without one got the recipe's default (`withSlotRecipe`,
// `v1.9.0:system/primitive-factory.tsx`). v2 styles every slot from the root.

// v1 rendered fade on the content: CollapsibleRoot (`withNoRecipe`) ignored
// its effect, so it goes and the content's moves up
export const Collapse = () => (
  <CollapsibleRoot effect="none">
    <CollapsibleContent effect="fade">Content</CollapsibleContent>
  </CollapsibleRoot>
)

// v1 rendered expandIn, the default: the root's effect goes
export const CollapseRootOnly = () => (
  <CollapsibleRoot effect="fade">
    <CollapsibleContent>Content</CollapsibleContent>
  </CollapsibleRoot>
)

// v1 rendered an lg input (the default): the field recipe's size styles only
// the input, so `Field` and `FieldInputRoot` ignored theirs. `Input` keeps
// its own size in v2, as in v1.
export const Fields = () => (
  <>
    <Field label="Name" size="sm">
      <Input name="name" />
    </Field>
    <Field label="Code" size="sm">
      <Input name="code" size="md" />
    </Field>
    <FieldRoot size="md">
      <FieldInputRoot size="sm">
        <FieldInput size="sm" />
      </FieldInputRoot>
    </FieldRoot>
  </>
)

// v1 rendered formSection on both: they move up together
export const Legend = () => (
  <FieldsetRoot usage="fieldGroup">
    <FieldsetLegend usage="formSection">Legend</FieldsetLegend>
    <FieldsetHelperText usage="formSection">Help</FieldsetHelperText>
  </FieldsetRoot>
)

// v1 rendered a formSection legend and a fieldGroup helper text: v2 can't,
// so it's flagged
export const LegendOnly = () => (
  <FieldsetRoot>
    <FieldsetLegend usage="formSection">Legend</FieldsetLegend>
    <FieldsetHelperText>Help</FieldsetHelperText>
  </FieldsetRoot>
)

// v1 rendered a formSection legend; another component may render a
// fieldGroup helper text in this fieldset, so it's flagged
export const LegendElsewhere = () => (
  <FieldsetRoot>
    <FieldsetLegend usage="formSection">Legend</FieldsetLegend>
    <Custom />
  </FieldsetRoot>
)

// v1 rendered an md root and md inputs: md moves to the root
export const Pins = () => (
  <PinInputRoot size="md">
    <PinInputInput index={0} size="md" />
    <PinInputInput index={1} size="md" />
  </PinInputRoot>
)

// v1 rendered an lg root (the default) and md inputs: flagged
export const PinsMixed = () => (
  <PinInputRoot>
    <PinInputInput index={0} size="md" />
  </PinInputRoot>
)

// v1 rendered sm radios (the default): the root's size styled no slot of its
// own. Its orientation styled the root, and stays.
export const Radios = () => (
  <RadioGroupRoot size="md" orientation="vertical">
    <Radio value="a">A</Radio>
    <RadioGroupItem value="b">
      <RadioGroupItemControl />
      <RadioGroupItemText>B</RadioGroupItemText>
    </RadioGroupItem>
  </RadioGroupRoot>
)

// v1 rendered md radios: the parts' size moves up
export const RadioParts = ({ items }: { items: string[] }) => (
  <RadioGroupRoot>
    {items.map((item) => (
      <RadioGroupItem key={item} value={item}>
        <RadioGroupItemControl size="md" />
        <RadioGroupItemText size="md">{item}</RadioGroupItemText>
      </RadioGroupItem>
    ))}
  </RadioGroupRoot>
)

// v1 rendered warning stars: the item's palette moves up. The root's palette
// and the item's size styled nothing (both style other slots).
export const Stars = () => (
  <RatingRoot palette="action">
    <RatingItem index={1} palette="warning" size="md" />
  </RatingRoot>
)

// v1 rendered an md root (the default) and md content: the content's size
// moves to the root, where it's the same
export const Picker = ({ collection }: { collection: any }) => (
  <SelectParts.Root collection={collection}>
    <SelectParts.Content size={'md'}>Options</SelectParts.Content>
  </SelectParts.Root>
)

// v1 rendered an md root and lg content: flagged
export const PickerMixed = ({ collection }: { collection: any }) => (
  <SelectParts.Root collection={collection}>
    <SelectParts.Content size="lg">Options</SelectParts.Content>
  </SelectParts.Root>
)
