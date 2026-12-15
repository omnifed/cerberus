import { ScrollArea } from '@cerberus-design/react'
import { styled } from 'styled-system/jsx'
import { MONTHS, REGIONS } from './data'

export function BothAxesDemo() {
  return (
    <ScrollArea
      border="1px solid"
      borderColor="page.border.initial"
      h="14rem"
      maxW="32rem"
      rounded="md"
      w="full"
    >
      <styled.table borderCollapse="collapse" textStyle="body-sm">
        <styled.thead>
          <styled.tr>
            <styled.th
              bgColor="page.surface.100"
              left="0"
              pos="sticky"
              px="md"
              py="sm"
              textAlign="left"
            >
              Region
            </styled.th>
            {MONTHS.map((month) => (
              <styled.th
                key={month}
                minW="5rem"
                px="md"
                py="sm"
                textAlign="right"
              >
                {month}
              </styled.th>
            ))}
          </styled.tr>
        </styled.thead>
        <styled.tbody>
          {[
            ...REGIONS,
            ...REGIONS.map((r) => ({ ...r, name: `${r.name} 2` })),
          ].map((region) => (
            <styled.tr
              key={region.name}
              borderTop="1px solid"
              borderColor="page.border.initial"
            >
              <styled.th
                bgColor="page.surface.100"
                left="0"
                pos="sticky"
                px="md"
                py="sm"
                textAlign="left"
                whiteSpace="nowrap"
              >
                {region.name}
              </styled.th>
              {region.values.map((value, i) => (
                <styled.td key={MONTHS[i]} px="md" py="sm" textAlign="right">
                  {value}k
                </styled.td>
              ))}
            </styled.tr>
          ))}
        </styled.tbody>
      </styled.table>
    </ScrollArea>
  )
}
