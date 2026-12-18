import {
  DatePicker,
  DatePickerCalendar as Calendar,
  DatePickerParts,
  DatePickerPositioner,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 dropped these children; v2 renders them after the views
export const Footer = () => (
  <DatePicker>
    <Calendar>
      <p>Pick a weekday</p>
    </Calendar>
  </DatePicker>
)

// A positioner with props, through a fragment, under a namespace import
export const Positioned = () => (
  <C.DatePickerCalendar>
    <>
      <DatePickerParts.Positioner className="wide" />
    </>
  </C.DatePickerCalendar>
)

// Children passed through a wrapper with a spread
export const Wrapper = ({ children, ...props }: any) => (
  <Calendar {...props}>{children}</Calendar>
)

// Mixed flat and namespace use: a positioner with children
export const Mixed = () => (
  <Calendar>
    <C.DatePickerPositioner>
      <span />
    </C.DatePickerPositioner>
  </Calendar>
)

// Near misses: no children, a comment, and an empty positioner patch
export const NearMiss = () => (
  <>
    <Calendar />
    <Calendar>
      {/* the default views */}
      <DatePickerPositioner />
    </Calendar>
  </>
)
