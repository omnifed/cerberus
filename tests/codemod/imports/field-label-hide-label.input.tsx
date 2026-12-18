import {
  Field,
  FieldLabel,
  FieldLabel as Label,
  FieldParts,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 hid the label with a srOnly class; v2 needs the srOnly style prop
export const Hidden = () => (
  <>
    <FieldLabel hideLabel>Search</FieldLabel>
    <Label hideLabel={true} htmlFor="q">
      Search
    </Label>
    <C.FieldParts.Label hideLabel />
  </>
)

// hideLabel={false} hid nothing in v1, and is dropped
export const Shown = () => <FieldParts.Label hideLabel={false}>Name</FieldParts.Label>

// A variable, a spread after it, or srOnly already set: flagged
export const Unsure = ({ hide, ...props }: { hide: boolean }) => (
  <>
    <FieldLabel hideLabel={hide}>Search</FieldLabel>
    <FieldLabel hideLabel {...props}>
      Search
    </FieldLabel>
    <C.FieldLabel hideLabel srOnly={false}>
      Search
    </C.FieldLabel>
  </>
)

// Near misses: the Field abstraction still takes hideLabel, and a spread
// before it can't override it
export const NearMiss = (props: object) => (
  <>
    <Field label="Search" hideLabel>
      <input />
    </Field>
    <FieldLabel {...props} hideLabel>
      Search
    </FieldLabel>
    <FieldLabel>Search</FieldLabel>
  </>
)
