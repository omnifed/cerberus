import { Field } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 hid the label with a srOnly class; v2 needs the srOnly style prop
export const Hidden = () => (
  <>
    <Field.Label srOnly>Search</Field.Label>
    <Field.Label srOnly htmlFor="q">
      Search
    </Field.Label>
    <C.Field.Label srOnly />
  </>
)

// hideLabel={false} hid nothing in v1, and is dropped
export const Shown = () => <Field.Label>Name</Field.Label>

// A variable, a spread after it, or srOnly already set: flagged
export const Unsure = ({ hide, ...props }: { hide: boolean }) => (
  <>
    {/* TODO(cerberus-v2): v1 FieldLabel hid itself with hideLabel. v2 Field.Label passes hideLabel to the DOM and stays visible: use the srOnly style prop, as a literal (Panda can't read a variable), or render both labels and pick one. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-label-hide-label] */}
    <Field.Label hideLabel={hide}>Search</Field.Label>
    {/* TODO(cerberus-v2): v1 FieldLabel hid itself with hideLabel. v2 Field.Label passes hideLabel to the DOM and stays visible: use the srOnly style prop, as a literal (Panda can't read a variable), or render both labels and pick one. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-label-hide-label] */}
    <Field.Label hideLabel {...props}>
      Search
    </Field.Label>
    {/* TODO(cerberus-v2): v1 FieldLabel hid itself with hideLabel. v2 Field.Label passes hideLabel to the DOM and stays visible: use the srOnly style prop, as a literal (Panda can't read a variable), or render both labels and pick one. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#field [field-label-hide-label] */}
    <C.Field.Label hideLabel srOnly={false}>
      Search
    </C.Field.Label>
  </>
)

// Near misses: the Field abstraction still takes hideLabel, and a spread
// before it can't override it
export const NearMiss = (props: object) => (
  <>
    <Field label="Search" hideLabel>
      <input />
    </Field>
    <Field.Label {...props} srOnly>
      Search
    </Field.Label>
    <Field.Label>Search</Field.Label>
  </>
)
