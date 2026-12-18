import { Avatar, Avatar as Picture } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// A fallback only: v1 showed no image, v2 adds one from src
export const FallbackOnly = () => (
  // TODO(cerberus-v2): v1 Avatar rendered only its children, in their order. v2 Avatar reads a direct AvatarFallback or AvatarImage child as props for its own fallback or image, renders the other one from the fallback, src and alt props, and drops both when it has other children. Pass fallback, src and alt as props, or give it a fallback with children and then an image. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [avatar-part-child]
  <Avatar src="/me.png" alt="Me">
    <Avatar.Fallback>CB</Avatar.Fallback>
  </Avatar>
)

// An image only, self-closing, under a namespace import: v2 adds a fallback
export const ImageOnly = () => (
  // TODO(cerberus-v2): v1 Avatar rendered only its children, in their order. v2 Avatar reads a direct AvatarFallback or AvatarImage child as props for its own fallback or image, renders the other one from the fallback, src and alt props, and drops both when it has other children. Pass fallback, src and alt as props, or give it a fallback with children and then an image. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [avatar-part-child]
  <C.Avatar>
    <C.Avatar.Image src="/me.png" alt="Me" />
  </C.Avatar>
)

// A part next to other children: v2 renders only the other children
export const Mixed = () => (
  // TODO(cerberus-v2): v1 Avatar rendered only its children, in their order. v2 Avatar reads a direct AvatarFallback or AvatarImage child as props for its own fallback or image, renders the other one from the fallback, src and alt props, and drops both when it has other children. Pass fallback, src and alt as props, or give it a fallback with children and then an image. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [avatar-part-child]
  <Picture>
    <Avatar.Fallback>CB</Avatar.Fallback>
    <span className="badge" />
  </Picture>
)

// The image first, in a fragment: v2 renders the fallback first
export const Reordered = () => (
  // TODO(cerberus-v2): v1 Avatar rendered only its children, in their order. v2 Avatar reads a direct AvatarFallback or AvatarImage child as props for its own fallback or image, renders the other one from the fallback, src and alt props, and drops both when it has other children. Pass fallback, src and alt as props, or give it a fallback with children and then an image. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [avatar-part-child]
  <Avatar>
    <>
      <Avatar.Image src="/me.png" alt="Me" />
      <Avatar.Fallback>CB</Avatar.Fallback>
    </>
  </Avatar>
)

// A spread could set src, which v2 now gives the image
export const Spread = (props: any) => (
  // TODO(cerberus-v2): v1 Avatar rendered only its children, in their order. v2 Avatar reads a direct AvatarFallback or AvatarImage child as props for its own fallback or image, renders the other one from the fallback, src and alt props, and drops both when it has other children. Pass fallback, src and alt as props, or give it a fallback with children and then an image. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#children-are-part-overrides [avatar-part-child]
  <Avatar {...props}>
    <Avatar.Fallback>CB</Avatar.Fallback>
    <Avatar.Image />
  </Avatar>
)

// Near misses: a fallback with children then an image renders as v1 did,
// and so do children that aren't parts
export const NearMiss = () => (
  <>
    <Avatar>
      <Avatar.Fallback>CB</Avatar.Fallback>
      <Avatar.Image src="/me.png" alt="Me" />
    </Avatar>
    <Avatar>
      <img src="/me.png" alt="Me" />
    </Avatar>
  </>
)
