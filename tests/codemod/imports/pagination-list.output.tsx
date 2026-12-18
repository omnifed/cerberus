import { Pagination, type PaginationContextDetails } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// The v1 docs pattern: the context's own state, which v2 reads itself
export const Custom = () => (
  <Pagination.Root count={100} pageSize={10}>
    <Pagination.Context>
      {(pagination: PaginationContextDetails) => (
        <>
          <small>{pagination.page}</small>
          <Pagination.ItemList />
        </>
      )}
    </Pagination.Context>
  </Pagination.Root>
)

// Aliased, with layout, a function child, and a namespace import
export const Attached = () => (
  <C.Pagination.Root count={100} pageSize={10}>
    <Pagination.Context>
      {function render(state) {
        return <Pagination.ItemList layout="attached" key="items" />
      }}
    </Pagination.Context>
    <C.Pagination.Context>
      {(state) => <C.Pagination.CompactList layout="attached" />}
    </C.Pagination.Context>
  </C.Pagination.Root>
)

// Props v1 ignored, now passed to the DOM: flagged, and the context
// spread still goes
export const Extra = ({ pages }: { pages: any[] }) => (
  <Pagination.Context>
    {(pagination) => (
      <>
        {/* TODO(cerberus-v2): v1 ItemList rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-list-props] */}
        <Pagination.ItemList className="pages" />
        {/* TODO(cerberus-v2): v1 CompactText rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-list-props] */}
        <Pagination.CompactList layout="attached" page={2} totalPages={9} />
        {/* TODO(cerberus-v2): v1 ItemList rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-list-props] */}
        <Pagination.ItemList pages={pages} />
        {/* TODO(cerberus-v2): v1 ItemList rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-list-props] */}
        <Pagination.ItemList>
          <Pagination.Item className="page" />
        </Pagination.ItemList>
      </>
    )}
  </Pagination.Context>
)

// Not the context's state: flagged
export const Other = (props: PaginationContextDetails) => (
  <Pagination.Context>
    {(pagination) => {
      const shadow = { ...pagination, page: 1 }
      return (
        <>
          {/* TODO(cerberus-v2): v1 ItemList rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-list-props] */}
          <Pagination.ItemList {...props} />
          {/* TODO(cerberus-v2): v1 ItemList rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-list-props] */}
          <Pagination.ItemList {...shadow} />
          {/* TODO(cerberus-v2): v1 ItemList rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-list-props] */}
          <Pagination.ItemList {...pagination.pages} />
        </>
      )
    }}
  </Pagination.Context>
)

// A parameter of another function, or a name the callback declares again
export const NotContext = () => (
  <>
    <Pagination.Root count={100}>
      {[1].map((pagination: any) => (
        // TODO(cerberus-v2): v1 ItemList rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-list-props]
        <Pagination.ItemList key={pagination} {...pagination} />
      ))}
    </Pagination.Root>
    <Pagination.Context>
      {(pagination) => {
        {
          var pagination = { page: 1 } as any
        }
        // TODO(cerberus-v2): v1 ItemList rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-list-props]
        return <Pagination.ItemList {...pagination} />
      }}
    </Pagination.Context>
  </>
)

// A wrapper's own props, from a function declaration: flagged
export function Wrapper(props: PaginationContextDetails) {
  // TODO(cerberus-v2): v1 ItemList rendered from the pagination state in its props and ignored any other prop or child. v2 reads the state from context, passes every other prop to its Group, so these reach the DOM and a custom page or pages is ignored, and reads a Pagination part child as props for its own part. Remove them, and render it inside Pagination.Root or Pagination.RootProvider. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-list-props]
  return <Pagination.ItemList {...props} />
}

// Near misses: only layout, and children that aren't parts (or an Item,
// which CompactList doesn't read): ignored in v1 and v2
export const NearMiss = () => (
  <>
    <Pagination.ItemList layout="attached" />
    <Pagination.ItemList>
      <span>Pages</span>
    </Pagination.ItemList>
    <Pagination.CompactList layout="attached">
      <Pagination.Item />
    </Pagination.CompactList>
  </>
)
