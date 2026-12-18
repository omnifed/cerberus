import { Pagination } from '@cerberus-design/react'
import * as C from '@cerberus-design/react'

// v1 rendered an extra item before the list; v2 patches every item with it
export const ExtraItem = () => (
  // TODO(cerberus-v2): v1 Pagination rendered a direct PaginationPrevTrigger, PaginationNextTrigger, PaginationItem or PaginationEllipsis child before its list, as an extra element. v2 Pagination reads it as props for its own part: an Item or Ellipsis child patches every item or ellipsis, and its value, type and index are dropped. Render the extra element outside Pagination, or keep the child only to style the built-in part. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-part-child]
  <Pagination count={50}>
    <Pagination.Item type="page" value={1}>
      First
    </Pagination.Item>
  </Pagination>
)

// An aliased, self-closing trigger
export const Trigger = () => (
  // TODO(cerberus-v2): v1 Pagination rendered a direct PaginationPrevTrigger, PaginationNextTrigger, PaginationItem or PaginationEllipsis child before its list, as an extra element. v2 Pagination reads it as props for its own part: an Item or Ellipsis child patches every item or ellipsis, and its value, type and index are dropped. Render the extra element outside Pagination, or keep the child only to style the built-in part. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-part-child]
  <Pagination count={50}>
    <Pagination.NextTrigger />
  </Pagination>
)

// A namespace import, a spread, and `*Parts` items from a map
export const Mapped = ({ pages }: { pages: number[] }) => (
  // TODO(cerberus-v2): v1 Pagination rendered a direct PaginationPrevTrigger, PaginationNextTrigger, PaginationItem or PaginationEllipsis child before its list, as an extra element. v2 Pagination reads it as props for its own part: an Item or Ellipsis child patches every item or ellipsis, and its value, type and index are dropped. Render the extra element outside Pagination, or keep the child only to style the built-in part. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-part-child]
  <C.Pagination count={50} {...{ pageSize: 10 }}>
    {pages.map((page) => (
      <Pagination.Item key={page} type="page" value={page} />
    ))}
  </C.Pagination>
)

// A function callback with a return, and a ternary
export const Returned = ({ pages, more }: { pages: number[]; more: boolean }) => (
  <>
    {/* TODO(cerberus-v2): v1 Pagination rendered a direct PaginationPrevTrigger, PaginationNextTrigger, PaginationItem or PaginationEllipsis child before its list, as an extra element. v2 Pagination reads it as props for its own part: an Item or Ellipsis child patches every item or ellipsis, and its value, type and index are dropped. Render the extra element outside Pagination, or keep the child only to style the built-in part. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-part-child] */}
    <Pagination count={50}>
      {pages.map(function (page) {
        return <C.Pagination.Item key={page} type="page" value={page} />
      })}
    </Pagination>
    {/* TODO(cerberus-v2): v1 Pagination rendered a direct PaginationPrevTrigger, PaginationNextTrigger, PaginationItem or PaginationEllipsis child before its list, as an extra element. v2 Pagination reads it as props for its own part: an Item or Ellipsis child patches every item or ellipsis, and its value, type and index are dropped. Render the extra element outside Pagination, or keep the child only to style the built-in part. https://cerberus.digitalu.design/docs/get-started/migrating-to-v2#pagination [pagination-part-child] */}
    <Pagination count={50}>
      {more ? <Pagination.Ellipsis index={1} /> : null}
    </Pagination>
  </>
)

const renderPage = (page: number) => <span key={page}>{page}</span>

// Near misses: v1 PrevTrigger is another component, and content, a callback
// passed by name, and a map that returns nothing all render as before
export const NearMiss = ({ pages }: { pages: number[] }) => (
  <Pagination count={50}>
    <Pagination.PrevTriggerWithIcon />
    <span>Pages</span>
    {pages.map(renderPage)}
    {pages.map((page) => {
      console.log(page)
    })}
    {pages.forEach}
  </Pagination>
)
