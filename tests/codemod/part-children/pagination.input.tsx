import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationNextTrigger as Next,
  PaginationParts,
  PrevTrigger,
} from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 rendered an extra item before the list; v2 patches every item with it
export const ExtraItem = () => (
  <Pagination count={50}>
    <PaginationItem type="page" value={1}>
      First
    </PaginationItem>
  </Pagination>
)

// An aliased, self-closing trigger
export const Trigger = () => (
  <Pagination count={50}>
    <Next />
  </Pagination>
)

// A namespace import, a spread, and `*Parts` items from a map
export const Mapped = ({ pages }: { pages: number[] }) => (
  <C.Pagination count={50} {...{ pageSize: 10 }}>
    {pages.map((page) => (
      <PaginationParts.Item key={page} type="page" value={page} />
    ))}
  </C.Pagination>
)

// A function callback with a return, and a ternary
export const Returned = ({ pages, more }: { pages: number[]; more: boolean }) => (
  <>
    <Pagination count={50}>
      {pages.map(function (page) {
        return <C.PaginationItem key={page} type="page" value={page} />
      })}
    </Pagination>
    <Pagination count={50}>
      {more ? <PaginationEllipsis index={1} /> : null}
    </Pagination>
  </>
)

const renderPage = (page: number) => <span key={page}>{page}</span>

// Near misses: v1 PrevTrigger is another component, and content, a callback
// passed by name, and a map that returns nothing all render as before
export const NearMiss = ({ pages }: { pages: number[] }) => (
  <Pagination count={50}>
    <PrevTrigger />
    <span>Pages</span>
    {pages.map(renderPage)}
    {pages.map((page) => {
      console.log(page)
    })}
    {pages.forEach}
  </Pagination>
)
