import { sortSizeVariants } from '@/lib/design-system'
import { type FieldVariantProps } from '@/styled-system/recipes'
import { Field, For, Input, cerberus } from '@cerberus-design/react'
import { Fragment } from 'react'
import { Grid } from 'styled-system/jsx'
import data from 'styled-system/specs/design-system.json'

const sizes = sortSizeVariants(
  data.slotRecipes.field.variants.size.values as Extract<
    FieldVariantProps['size'],
    string
  >[],
)

export function SizeDemo() {
  return (
    <Grid
      alignItems="center"
      gap="md"
      gridTemplateColumns="auto 1fr"
      px="lg"
      w="full"
    >
      <For each={sizes}>
        {(size) => (
          <Fragment key={size}>
            <cerberus.small>{size}:</cerberus.small>
            <Field
              size={size}
              label="Email"
              helperText="The input takes its size from the Field"
            >
              <Input name={`email-${size}`} type="email" />
            </Field>
          </Fragment>
        )}
      </For>
    </Grid>
  )
}
