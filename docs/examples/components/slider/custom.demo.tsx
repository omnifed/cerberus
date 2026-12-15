'use client'

import { HStack } from '@/styled-system/jsx'
import { Slider } from '@cerberus-design/react'

export function CustomDemo() {
  return (
    <HStack w="3/4">
      <Slider defaultValue={[40]} transform="skewX(-10deg)">
        <Slider.Label textStyle="heading-xs" textTransform="uppercase">
          Heads awake
        </Slider.Label>
        <Slider.ValueText color="danger.text.initial" fontFamily="mono" />

        <Slider.Track bgColor="page.surface.200" rounded="none" />
        <Slider.Range
          bgColor="danger.bg.initial"
          bgImage="none"
          rounded="none"
        />
        <Slider.Thumb
          index={0}
          bgColor="page.surface.initial"
          borderColor="danger.border.initial"
          rounded="xs"
          _dragging={{ bgColor: 'danger.bg.initial', scale: '1.2' }}
        />
      </Slider>
    </HStack>
  )
}
