import { Input } from '@cerberus-design/react'
import { Hint } from '../../src/hint'
import { Section } from '../../src/section'

export default function ProfilePage() {
  return (
    <Section label="Name">
      <Input name="name" />
      <Hint />
    </Section>
  )
}
