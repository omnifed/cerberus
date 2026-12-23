/**
 * The v1 booking app in the codemod page's tour. `data.test.ts` runs the real
 * transforms on it and compares the result with `docs/data/migration/tour.json`.
 */
export const TOUR_APP: Record<string, string> = {
  'panda.config.ts': `import { createCerberusConfig, createCerberusPreset } from '@cerberus/panda-preset'

export default createCerberusConfig({
  presets: [createCerberusPreset()],
  include: ['./node_modules/@cerberus/react/dist/panda.buildinfo.json', './src/**/*.{ts,tsx}'],
  clean: true,
})
`,
  'src/app/layout.tsx': `import { Poppins } from 'next/font/google'

const poppins = Poppins({ subsets: ['latin'], weight: '400', variable: '--font-poppins' })

export default function Layout({ children }) {
  return (
    <html data-panda-theme="cerberus" data-color-mode="dark">
      <body className={poppins.variable}>{children}</body>
    </html>
  )
}
`,
  'src/app/page.tsx': `import { Button, Text } from '@cerberus-design/react'
import { BookingDialog } from '../booking-dialog'
import { TripFilters } from '../trip-filters'
import { TripTable } from '../trip-table'
import { GuestForm } from '../guest-form'

export default function Page() {
  return (
    <>
      <Text as="h1">Your trips</Text>
      <TripFilters />
      <TripTable />
      <GuestForm />
      <BookingDialog />
      <Button shape="default">Book a trip</Button>
    </>
  )
}
`,
  'src/booking-dialog.tsx': `import {
  Button,
  Dialog,
  DialogCloseTrigger,
  DialogDescription,
  DialogHeading,
  DialogProvider,
  DialogTrigger,
} from '@cerberus-design/react'

export function BookingDialog() {
  return (
    <DialogProvider lazyLoad>
      <DialogTrigger asChild>
        <Button>Review booking</Button>
      </DialogTrigger>
      <Dialog size="sm">
        <DialogHeading>Athens to Santorini</DialogHeading>
        <DialogDescription>Four nights in Oia, two travelers.</DialogDescription>
        <DialogCloseTrigger asChild>
          <Button shape="default">Confirm</Button>
        </DialogCloseTrigger>
      </Dialog>
    </DialogProvider>
  )
}
`,
  'src/trip-filters.tsx': `import { Tag } from '@cerberus-design/react'

export function TripFilters({ clear }) {
  return (
    <div>
      <Tag gradient="charon-light" usage="filled">
        Best price
      </Tag>
      <Tag palette="info" onClick={clear}>
        Ferry
      </Tag>
      <Tag shape="square" onClick={clear}>
        Sea view
      </Tag>
    </div>
  )
}
`,
  'src/trip-badges.tsx': `import { Tag } from '@cerberus-design/react'

export const NewBadge = () => (
  <Tag gradient="charon-light" usage="filled">
    New route
  </Tag>
)
`,
  'src/trip-table.tsx': `import { Table, Tbody, Td, Th, Thead, Tr } from '@cerberus-design/react'

export function TripTable() {
  return (
    <Table.Root caption="Upcoming trips">
      <Thead>
        <Tr>
          <Th>Trip</Th>
          <Th>Nights</Th>
        </Tr>
      </Thead>
      <Tbody decoration="zebra">
        <Tr>
          <Td>Santorini</Td>
          <Td>4</Td>
        </Tr>
      </Tbody>
    </Table.Root>
  )
}
`,
  'src/guest-form.tsx': `import {
  Field,
  FieldHelperText,
  FieldLabel,
  Input,
  useAvatarContext,
} from '@cerberus-design/react'

export function GuestForm() {
  const avatar = useAvatarContext()
  return (
    <form>
      <Field label="Email">
        <Input type="email" />
      </Field>
      <FieldHelperText>We send your tickets here.</FieldHelperText>
      <Field>
        <FieldLabel hideLabel>Travelers</FieldLabel>
        <Input />
      </Field>
      {avatar.loaded ? 'Ready' : null}
    </form>
  )
}
`,
  'src/trip-menu.tsx': `import { Button, MenuContent, MenuItem, MenuProvider, MenuTrigger } from '@cerberus-design/react'

export const TripMenu = () => (
  <MenuProvider>
    <MenuTrigger>
      <Button>Options</Button>
    </MenuTrigger>
    <MenuContent>
      <MenuItem value="share">Share</MenuItem>
      <MenuItem value="cancel">Cancel trip</MenuItem>
    </MenuContent>
  </MenuProvider>
)
`,
  'src/theme.css': `[data-color-mode='dark'] .hero {
  font-family: var(--font-poppins);
}
`,
}
