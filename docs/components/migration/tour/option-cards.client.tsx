'use client'

import { css } from '@/styled-system/css'
import { cerberus, RadioGroup } from '@cerberus-design/react'

export interface Option {
  id: string
  label: string
  detail: string
  recommended?: boolean
}

const option = css({
  alignItems: 'flex-start',
  bgColor: 'page.surface.initial',
  border: '1px solid',
  borderColor: 'page.border.initial',
  color: 'page.text.initial',
  cursor: 'pointer',
  gap: '0.75rem',
  px: 'md',
  py: '0.875rem',
  rounded: 'xl',
  w: 'full',
  _hover: { borderColor: 'page.border.200' },
  _checked: {
    bgColor: 'action.navigation.initial/10',
    borderColor: 'action.navigation.initial',
    boxShadow: '0 0 0 1px token(colors.action.navigation.initial)',
  },
})

interface OptionCardsProps {
  label: string
  options: Option[]
  value: string
  onChange: (value: string) => void
}

export function OptionCards(props: OptionCardsProps) {
  return (
    <RadioGroup.Root
      alignItems="stretch"
      flexDirection="column"
      gap="0.625rem"
      onValueChange={({ value }) => value && props.onChange(value)}
      orientation="vertical"
      value={props.value}
    >
      <RadioGroup.Label srOnly>{props.label}</RadioGroup.Label>
      {props.options.map((item) => (
        <RadioGroup.Item className={option} key={item.id} value={item.id}>
          <RadioGroup.ItemHiddenInput />
          <RadioGroup.ItemControl flexShrink="0" mt="2px" />
          <RadioGroup.ItemText display="block" flex="1">
            <cerberus.span fontWeight="600">{item.label}</cerberus.span>
            {item.recommended && (
              <cerberus.span
                color="success.text.100"
                fontSize="xs"
                fontWeight="600"
                ms="sm"
              >
                Recommended
              </cerberus.span>
            )}
            <cerberus.span
              color="page.text.200"
              display="block"
              fontSize="0.8125rem"
              lineHeight="1.5"
              pt="2px"
            >
              {item.detail}
            </cerberus.span>
          </RadioGroup.ItemText>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  )
}
