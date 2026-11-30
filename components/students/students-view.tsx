'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Card } from '@/components/shared/card'
import { FilterBar, type FilterField, type FilterValues } from '@/components/shared/filter-bar'
import { PageHeading } from '@/components/shared/page-heading'
import { Pagination } from '@/components/shared/pagination'
import { SearchInput } from '@/components/shared/search-input'
import { StudentFormModal } from '@/components/students/student-form-modal'
import { StudentTable } from '@/components/students/student-table'
import { bursaryStatusFilters, paymentStatusFilters, studentSorts, type StudentFilters, type StudentPage } from '@/lib/students/types'

type Props = { data: StudentPage; filters: StudentFilters; canManage: boolean; openAdd: boolean }

/** Search param for each filter. */
const paramNames: Record<keyof Omit<StudentFilters, 'page'>, string> = { q: 'q', className: 'class', bursary: 'bursary', bursaryType: 'btype', group: 'group', status: 'status', sort: 'sort' }

export function StudentsView({ data, filters, canManage, openAdd }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [query, setQuery] = useState(filters.q)
  const [adding, setAdding] = useState(openAdd)
  const [pending, startTransition] = useTransition()

  const hrefFor = (next: Partial<StudentFilters>) => {
    const merged = { ...filters, q: query.trim(), page: 1, ...next }
    const params = new URLSearchParams()
    for (const [key, name] of Object.entries(paramNames) as [keyof typeof paramNames, string][]) {
      const value = merged[key]
      if (value && !(key === 'sort' && value === 'name')) params.set(name, value)
    }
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

  const fields: FilterField[] = [
    { key: 'className', label: 'Class', allLabel: 'All classes', options: data.classes.map(c => ({ value: c.name, label: c.name })) },
    { key: 'bursary', label: 'Bursary', allLabel: 'All students', options: data.bursaryTypes.length ? bursaryStatusFilters : [] },
    { key: 'bursaryType', label: 'Bursary type', allLabel: 'Any bursary', options: data.bursaryTypes, showWhen: v => v.bursary === 'with' },
    { key: 'status', label: 'Payment status', allLabel: 'All statuses', options: paymentStatusFilters },
    { key: 'group', label: 'Payment group', allLabel: 'All groups', options: data.groups },
  ]
  const values: FilterValues = { className: filters.className, bursary: filters.bursary, bursaryType: filters.bursaryType, status: filters.status, group: filters.group, sort: filters.sort }

  const filtered = Boolean(filters.q || filters.className || filters.bursary || filters.group || filters.status)
  const summary = data.allTotal !== null && filtered ? `Showing ${data.total.toLocaleString('en-NG')} of ${data.allTotal.toLocaleString('en-NG')} students` : `${data.total.toLocaleString('en-NG')} students`

  return (
    <section className="page-section">
      <PageHeading
        title="Students"
        description="Manage student records and fee status."
        actions={canManage ? <button className="primary-button" onClick={() => setAdding(true)}><Plus /> Add Student</button> : undefined}
      />
      <FilterBar
        search={<SearchInput value={query} onChange={setQuery} placeholder="Search by name or admission number" />}
        fields={fields}
        values={values}
        sortOptions={studentSorts}
        onChange={next => go(next as Partial<StudentFilters>)}
        summary={summary}
      />
      <div aria-busy={pending} style={{ opacity: pending ? 0.55 : 1, transition: 'opacity .15s' }}>
        {data.rows.length ? (
          <StudentTable students={data.rows} />
        ) : (
          <Card><p className="field-hint">{filtered ? 'No student matches these filters. Remove a filter to see more.' : 'No students yet.'}</p></Card>
        )}
      </div>
      <Pagination page={data.page} pageSize={data.pageSize} total={data.total} href={page => hrefFor({ page })} />
      {adding && <StudentFormModal classes={data.classes} onClose={closeAdd} />}
    </section>
  )
}
