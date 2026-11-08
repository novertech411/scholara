'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Plus, SlidersHorizontal } from 'lucide-react'
import { Card } from '@/components/shared/card'
import { PageHeading } from '@/components/shared/page-heading'
import { Pagination } from '@/components/shared/pagination'
import { SearchInput } from '@/components/shared/search-input'
import { StudentFormModal } from '@/components/students/student-form-modal'
import { StudentTable } from '@/components/students/student-table'
import { paymentStatusFilters, type StudentFilters, type StudentPage } from '@/lib/students/types'

type Props = { data: StudentPage; filters: StudentFilters; canManage: boolean; openAdd: boolean }

export function StudentsView({ data, filters, canManage, openAdd }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [query, setQuery] = useState(filters.q)
  const [showFilters, setShowFilters] = useState(Boolean(filters.className || filters.status))
  const [adding, setAdding] = useState(openAdd)
  const [pending, startTransition] = useTransition()

  const hrefFor = (next: Partial<StudentFilters>) => {
    const merged = { ...filters, q: query.trim(), page: 1, ...next }
    const params = new URLSearchParams()
    if (merged.q) params.set('q', merged.q)
    if (merged.className) params.set('class', merged.className)
    if (merged.status) params.set('status', merged.status)
    if (merged.page > 1) params.set('page', String(merged.page))
    const text = params.toString()
    return text ? `${pathname}?${text}` : pathname
  }
  const go = (next: Partial<StudentFilters>) => startTransition(() => router.replace(hrefFor(next), { scroll: false }))

  // Search shortly after typing stops, without losing the cursor.
  const lastSearched = useRef(filters.q)
  useEffect(() => {
    const clean = query.trim()
    if (clean === lastSearched.current) return
    const timer = setTimeout(() => {
      lastSearched.current = clean
      go({ q: clean })
    }, 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a change in the search box should trigger this
  }, [query])

  const closeAdd = () => {
    setAdding(false)
    if (openAdd) router.replace(hrefFor({}), { scroll: false })
  }

  const filtered = Boolean(filters.q || filters.className || filters.status)

  return (
    <section className="page-section">
      <PageHeading
        title="Students"
        description="Manage student records and fee status."
        actions={canManage ? <button className="primary-button" onClick={() => setAdding(true)}><Plus /> Add Student</button> : undefined}
      />
      <div className="toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="Search by name or admission number" />
        <button className="filter-button" aria-expanded={showFilters} onClick={() => setShowFilters(v => !v)}><SlidersHorizontal /> Filters</button>
      </div>
      {showFilters && (
        <div className="form-grid student-filters" style={{ marginBottom: 17 }}>
          <label>
            Class
            <select value={filters.className} onChange={e => go({ className: e.target.value })}>
              <option value="">All classes</option>
              {data.classes.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </label>
          <label>
            Payment status
            <select value={filters.status} onChange={e => go({ status: e.target.value })}>
              <option value="">All statuses</option>
              {paymentStatusFilters.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
        </div>
      )}
      <div aria-busy={pending} style={{ opacity: pending ? 0.55 : 1, transition: 'opacity .15s' }}>
        {data.rows.length ? (
          <StudentTable students={data.rows} />
        ) : (
          <Card><p className="field-hint">{filtered ? 'No student matches this search.' : 'No students yet.'}</p></Card>
        )}
      </div>
      <Pagination page={data.page} pageSize={data.pageSize} total={data.total} href={page => hrefFor({ page })} />
      {adding && <StudentFormModal classes={data.classes} onClose={closeAdd} />}
    </section>
  )
}
