import {
  CircularProgress,
  CircularProgressLabel,
  CircularProgressValueText,
  ProgressBar,
  ProgressBarBar as Bar,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 ignored these children; v2 renders them, so they are dropped
export const Children = () => (
  <>
    <CircularProgress now={50}>Uploading</CircularProgress>
    <ProgressBar id="upload" now={50}>
      <span>50%</span>
    </ProgressBar>
  </>
)

// A part with props or children patches it in v2; v1 ignored it: dropped
export const Patches = () => (
  <>
    <CircularProgress now={50}>
      <CircularProgressLabel>Saving</CircularProgressLabel>
    </CircularProgress>
    <C.ProgressBar id="upload" now={50}>
      <C.ProgressBarBar bgColor="danger.bg.initial" />
    </C.ProgressBar>
  </>
)

// A child behind a condition, through a fragment
export const Conditional = ({ done }: { done: boolean }) => (
  <C.CircularProgress now={50}>
    <>{done && <span>Done</span>}</>
  </C.CircularProgress>
)

// Near misses: self-closing, an empty patch (aliased) and a comment
export const NearMiss = () => (
  <>
    <CircularProgress now={50} />
    <CircularProgress now={50}>
      <CircularProgressValueText />
    </CircularProgress>
    <ProgressBar id="upload" now={50}>
      <Bar />
    </ProgressBar>
    <ProgressBar id="upload" now={50}>
      {/* the bar */}
    </ProgressBar>
  </>
)
