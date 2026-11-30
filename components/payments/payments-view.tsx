'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { PaymentTable } from '@/components/payments/payment-table'
import { Card } from '@/components/shared/card'
import { FilterBar, type FilterField, type FilterValues } from '@/components/shared/filter-bar'
import { Pagination } from '@/components/shared/pagination'
import { SearchInput } from '@/components/shared/search-input'
import type { FilterOption } from '@/lib/bursaries/types'
import { hasPaymentFilters, paymentMethodOptions, paymentSorts, paymentStatusOptions, paymentTypeOptions, type PaymentFilters, type PaymentPage } from '@/lib/payments/types'

type Props = {
  data: PaymentPage
  filters: PaymentFilters
  classes: FilterOption[]
  bursaryTypes: FilterOption[]
  /** Sessions (`s:<id>`) and terms (`t:<id>`). */
  periods: FilterOption[]
}

/** Search param for each filter. */
const paramNames: Record<keyof Omit<PaymentFilters, 'page'>, string> = {
  q: 'q', className: 'class', bursaryType: 'btype', status: 'status', method: 'method', type: 'type', from: 'from', to: 'to', period: 'period', sort: 'sort',
}

/** The Individual tab of the Payments page: filters, the table and its pages. */
export function PaymentsView({ data, filters, classes, bursaryTypes, periods }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [query, setQuery] = useState(filters.q)
  const [pending, startTransition] = useTransition()

  const hrefFor = (next: Partial<PaymentFilters>) => {
    const merged = { ...filters, q: query.trim(), page: 1, ...next }
    const params = new URLSearchParams()
    for (const [key, name] of Object.entries(paramNames) as [keyof typeof paramNames, string][]) {
      const value = merged[key]
      if (value && !(key === 'sort' && value === 'date_desc')) params.set(name, value)
    }
    if (merged.page > 1) params.set('page', String(merged.page))
    const text = params.toString()
    return text ? `${pathname}?${text}` : pathname
  }
  const go = (next: Partial<PaymentFilters>) => startTransition(() => router.replace(hrefFor(next), { scroll: false }))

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

  const fields: FilterField[] = [
    { key: 'period', label: 'Term or session', allLabel: 'All terms', options: periods },
    { key: 'className', label: 'Class', allLabel: 'All classes', options: classes },
    { key: 'bursaryType', label: 'Bursary type', allLabel: 'Any or none', options: bursaryTypes },
    { key: 'status', label: 'Payment status', allLabel: 'All statuses', options: paymentStatusOptions },
    { key: 'type', label: 'Payment type', allLabel: 'All', options: paymentTypeOptions },
    { key: 'method', label: 'Payment method', allLabel: 'All methods', options: paymentMethodOptions },
    { key: 'from', label: 'From date', type: 'date' },
    { key: 'to', label: 'To date', type: 'date' },
  ]
  const values: FilterValues = { period: filters.period, className: filters.className, bursaryType: filters.bursaryType, status: filters.status, method: filters.method, type: filters.type, from: filters.from, to: filters.to, sort: filters.sort }

  const filtered = hasPaymentFilters(filters)
  const count = (n: number) => `${n.toLocaleString('en-NG')} ${n === 1 ? 'payment' : 'payments'}`
  const summary = filtered && data.allTotal !== null ? `Showing ${data.total.toLocaleString('en-NG')} of ${count(data.allTotal)}` : count(data.total)
  const backwards = filters.from && filters.to && filters.from > filters.to

  return (
    <>
      <FilterBar
        search={<SearchInput value={query} onChange={setQuery} placeholder="Search by student, receipt or bank reference" />}
        fields={fields}
        values={values}
        sortOptions={paymentSorts}
        onChange={next => go(next as Partial<PaymentFilters>)}
        summary={summary}
      />
      {backwards && <p className="form-error" role="alert">The From date is after the To date, so no payment can match. Swap the dates.</p>}
      <div aria-busy={pending} style={{ opacity: pending ? 0.55 : 1, transition: 'opacity .15s' }}>
        {data.rows.length ? (
          <PaymentTable payments={data.rows} />
        ) : (
          <Card><p className="picker-empty">{filtered ? 'No payment matches these filters. Remove a filter to see more.' : 'No payments recorded yet.'}</p></Card>
        )}
      </div>
      <Pagination page={data.page} pageSize={data.pageSize} total={data.total} href={page => hrefFor({ page })} />
    </>
  )
}
