import {
  CompactText,
  ItemList,
  ItemList as Items,
  PaginationContext,
  PaginationParts,
  type PaginationContextDetails,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// The v1 docs pattern: the context's own state, which v2 reads itself
export const Custom = () => (
  <PaginationParts.Root count={100} pageSize={10}>
    <PaginationParts.Context>
      {(pagination: PaginationContextDetails) => (
        <>
          <small>{pagination.page}</small>
          <ItemList {...pagination} />
        </>
      )}
    </PaginationParts.Context>
  </PaginationParts.Root>
)

// Aliased, with layout, a function child, and a namespace import
export const Attached = () => (
  <C.PaginationParts.Root count={100} pageSize={10}>
    <PaginationContext>
      {function render(state) {
        return <Items layout="attached" key="items" {...state} />
      }}
    </PaginationContext>
    <C.PaginationContext>
      {(state) => <C.CompactText layout="attached" {...state} />}
    </C.PaginationContext>
  </C.PaginationParts.Root>
)

// Props v1 ignored, now passed to the DOM: flagged, and the context
// spread still goes
export const Extra = ({ pages }: { pages: any[] }) => (
  <PaginationParts.Context>
    {(pagination) => (
      <>
        <ItemList {...pagination} className="pages" />
        <CompactText layout="attached" page={2} totalPages={9} />
        <ItemList pages={pages} />
        <ItemList {...pagination}>
          <PaginationParts.Item className="page" />
        </ItemList>
      </>
    )}
  </PaginationParts.Context>
)

// Not the context's state: flagged
export const Other = (props: PaginationContextDetails) => (
  <PaginationParts.Context>
    {(pagination) => {
      const shadow = { ...pagination, page: 1 }
      return (
        <>
          <ItemList {...props} />
          <ItemList {...shadow} />
          <ItemList {...pagination.pages} />
        </>
      )
    }}
  </PaginationParts.Context>
)

// A parameter of another function, or a name the callback declares again
export const NotContext = () => (
  <>
    <PaginationParts.Root count={100}>
      {[1].map((pagination: any) => (
        <ItemList key={pagination} {...pagination} />
      ))}
    </PaginationParts.Root>
    <PaginationParts.Context>
      {(pagination) => {
        {
          var pagination = { page: 1 } as any
        }
        return <ItemList {...pagination} />
      }}
    </PaginationParts.Context>
  </>
)

// A wrapper's own props, from a function declaration: flagged
export function Wrapper(props: PaginationContextDetails) {
  return <ItemList {...props} />
}

// Near misses: only layout, and children that aren't parts (or an Item,
// which CompactList doesn't read): ignored in v1 and v2
export const NearMiss = () => (
  <>
    <ItemList layout="attached" />
    <ItemList>
      <span>Pages</span>
    </ItemList>
    <CompactText layout="attached">
      <PaginationParts.Item />
    </CompactText>
  </>
)
