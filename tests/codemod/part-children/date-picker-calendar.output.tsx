import { DatePicker } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 dropped these children; v2 renders them after the views
export const Footer = () => (
  <DatePicker>
    {/* TODO(cerberus-v2): v1 DatePickerCalendar ignored its children. v2 DatePicker.Calendar renders them after the day, month and year views, and reads a DatePicker.Positioner child as props for its positioner, without that child's children. Remove them to keep the v1 calendar. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [date-picker-calendar-children] */}
    <DatePicker.Calendar>
      <p>Pick a weekday</p>
    </DatePicker.Calendar>
  </DatePicker>
)

// A positioner with props, through a fragment, under a namespace import
export const Positioned = () => (
  // TODO(cerberus-v2): v1 DatePickerCalendar ignored its children. v2 DatePicker.Calendar renders them after the day, month and year views, and reads a DatePicker.Positioner child as props for its positioner, without that child's children. Remove them to keep the v1 calendar. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [date-picker-calendar-children]
  <C.DatePicker.Calendar>
    <>
      <DatePicker.Positioner className="wide" />
    </>
  </C.DatePicker.Calendar>
)

// Children passed through a wrapper with a spread
export const Wrapper = ({ children, ...props }: any) => (
  // TODO(cerberus-v2): v1 DatePickerCalendar ignored its children. v2 DatePicker.Calendar renders them after the day, month and year views, and reads a DatePicker.Positioner child as props for its positioner, without that child's children. Remove them to keep the v1 calendar. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [date-picker-calendar-children]
  <DatePicker.Calendar {...props}>{children}</DatePicker.Calendar>
)

// Mixed flat and namespace use: a positioner with children
export const Mixed = () => (
  // TODO(cerberus-v2): v1 DatePickerCalendar ignored its children. v2 DatePicker.Calendar renders them after the day, month and year views, and reads a DatePicker.Positioner child as props for its positioner, without that child's children. Remove them to keep the v1 calendar. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [date-picker-calendar-children]
  <DatePicker.Calendar>
    <C.DatePicker.Positioner>
      <span />
    </C.DatePicker.Positioner>
  </DatePicker.Calendar>
)

// Near misses: no children, a comment, and an empty positioner patch
export const NearMiss = () => (
  <>
    <DatePicker.Calendar />
    <DatePicker.Calendar>
      {/* the default views */}
      <DatePicker.Positioner />
    </DatePicker.Calendar>
  </>
)
