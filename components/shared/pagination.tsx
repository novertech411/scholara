import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type PaginationProps = {
  page: number
  pageSize: number
  total: number
  /** The link for a page, keeping any search or filters. */
  href: (page: number) => string
}

export function Pagination({ page, pageSize, total, href }: PaginationProps) {
  const pages = Math.max(Math.ceil(total / pageSize), 1)
  if (pages <= 1) return null
  return (
    <nav className="pagination-row" aria-label="Pages" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
      {page > 1 ? <Link className="secondary-button" href={href(page - 1)}><ChevronLeft /> Previous</Link> : <span />}
      <span role="status">Page {page} of {pages}</span>
      {page < pages ? <Link className="secondary-button" href={href(page + 1)}>Next <ChevronRight /></Link> : <span />}
    </nav>
  )
}
