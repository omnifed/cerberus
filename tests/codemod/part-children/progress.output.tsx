import { CircularProgress, ProgressBar } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 ignored these children; v2 renders them
export const Children = () => (
  <>
    {/* TODO(cerberus-v2): v1 CircularProgress ignored its children. v2 CircularProgress renders them after the label, and reads a Circle, CircleTrack, CircleRange, InfoGroup, ValueText or Label child as that part. Remove them to keep the v1 render, or use the label prop. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [circular-progress-children] */}
    <CircularProgress now={50}>Uploading</CircularProgress>
    {/* TODO(cerberus-v2): v1 ProgressBar ignored its children. v2 ProgressBar renders them after the bar, and reads a ProgressBar.Bar child as props for its bar. Remove them to keep the v1 render. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [progress-bar-children] */}
    <ProgressBar id="upload" now={50}>
      <span>50%</span>
    </ProgressBar>
  </>
)

// A part with props or children patches it: flagged
export const Patches = () => (
  <>
    {/* TODO(cerberus-v2): v1 CircularProgress ignored its children. v2 CircularProgress renders them after the label, and reads a Circle, CircleTrack, CircleRange, InfoGroup, ValueText or Label child as that part. Remove them to keep the v1 render, or use the label prop. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [circular-progress-children] */}
    <CircularProgress now={50}>
      <CircularProgress.Label>Saving</CircularProgress.Label>
    </CircularProgress>
    {/* TODO(cerberus-v2): v1 ProgressBar ignored its children. v2 ProgressBar renders them after the bar, and reads a ProgressBar.Bar child as props for its bar. Remove them to keep the v1 render. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [progress-bar-children] */}
    <C.ProgressBar id="upload" now={50}>
      <C.ProgressBar.Bar bgColor="danger.bg.initial" />
    </C.ProgressBar>
  </>
)

// A child behind a condition, through a fragment
export const Conditional = ({ done }: { done: boolean }) => (
  // TODO(cerberus-v2): v1 CircularProgress ignored its children. v2 CircularProgress renders them after the label, and reads a Circle, CircleTrack, CircleRange, InfoGroup, ValueText or Label child as that part. Remove them to keep the v1 render, or use the label prop. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [circular-progress-children]
  <C.CircularProgress now={50}>
    <>{done && <span>Done</span>}</>
  </C.CircularProgress>
)

// Near misses: self-closing, an empty patch (aliased) and a comment
export const NearMiss = () => (
  <>
    <CircularProgress now={50} />
    <CircularProgress now={50}>
      <CircularProgress.ValueText />
    </CircularProgress>
    <ProgressBar id="upload" now={50}>
      <ProgressBar.Bar />
    </ProgressBar>
    <ProgressBar id="upload" now={50}>
      {/* the bar */}
    </ProgressBar>
  </>
)
