import {
  Avatar,
  Avatar as Picture,
  AvatarFallback,
  AvatarImage,
  AvatarParts,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// A fallback only: v1 showed no image, v2 adds one from src
export const FallbackOnly = () => (
  <Avatar src="/me.png" alt="Me">
    <AvatarFallback>CB</AvatarFallback>
  </Avatar>
)

// An image only, self-closing, under a namespace import: v2 adds a fallback
export const ImageOnly = () => (
  <C.Avatar>
    <C.AvatarImage src="/me.png" alt="Me" />
  </C.Avatar>
)

// A part next to other children: v2 renders only the other children
export const Mixed = () => (
  <Picture>
    <AvatarParts.Fallback>CB</AvatarParts.Fallback>
    <span className="badge" />
  </Picture>
)

// The image first, in a fragment: v2 renders the fallback first
export const Reordered = () => (
  <Avatar>
    <>
      <AvatarImage src="/me.png" alt="Me" />
      <AvatarFallback>CB</AvatarFallback>
    </>
  </Avatar>
)

// A spread could set src, which v2 now gives the image
export const Spread = (props: any) => (
  <Avatar {...props}>
    <AvatarFallback>CB</AvatarFallback>
    <AvatarImage />
  </Avatar>
)

// Near misses: a fallback with children then an image renders as v1 did,
// and so do children that aren't parts
export const NearMiss = () => (
  <>
    <Avatar>
      <AvatarFallback>CB</AvatarFallback>
      <AvatarImage src="/me.png" alt="Me" />
    </Avatar>
    <Avatar>
      <img src="/me.png" alt="Me" />
    </Avatar>
  </>
)
