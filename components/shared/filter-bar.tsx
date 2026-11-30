'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { formatDate } from '@/lib/format'
import './filter-bar.css'

export type FilterValues = Record<string, string>

export type FilterField = {
  key: string
  label: string
  type?: 'select' | 'date'
  /** For selects. A select with no options is not shown. */
  options?: { value: string; label: string }[]
  /** The "no filter" option, e.g. "All classes". */
  allLabel?: string
  /** Shown, and its value kept, only when this returns true. */
  showWhen?: (values: FilterValues) => boolean
}

type Props = {
  fields: FilterField[]
  /** Every field's value, plus `sort`. Empty means no filter. */
  values: FilterValues
  onChange: (values: FilterValues) => void
  sortOptions: { value: string; label: string }[]
  /** The search box, shown first. */
  search: React.ReactNode
  /** e.g. "Showing 24 of 156 students". */
  summary?: React.ReactNode
}

/**
 * Filters for a list. Wide screens get a row of dropdowns that apply straight away. Below
 * 820px a Filters button opens a sheet from the bottom, applied with one button. Either
 * way, active filters show as chips that can be removed one at a time.
 */
export function FilterBar({ fields, values, onChange, sortOptions, search, summary }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false)

  const shownFields = (current: FilterValues) =>
    fields.filter(f => (f.type === 'date' || f.options?.length) && (!f.showWhen || f.showWhen(current)))

  /** Drops values for fields that are hidden, such as a bursary type once "All students" is chosen. */
  const clean = (next: FilterValues) => {
    const shown = new Set(shownFields(next).map(f => f.key))
    return Object.fromEntries(Object.entries(next).map(([key, value]) => [key, key === 'sort' || shown.has(key) ? value : '']))
  }

  const active = shownFields(values).filter(f => values[f.key])
  const chipText = (field: FilterField) => {
    const value = values[field.key]
    if (field.type === 'date') return `${field.label}: ${formatDate(value)}`
    return `${field.label}: ${field.options?.find(o => o.value === value)?.label ?? value}`
  }
  const clearAll = () => onChange({ ...Object.fromEntries(fields.map(f => [f.key, ''])), sort: values.sort })

  return (
    <div className="filter-area">
      <div className="filter-top">
        {search}
        <button type="button" className="filter-button filter-open" onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
          <SlidersHorizontal /> Filters{active.length > 0 && <b aria-label={`${active.length} active`}>{active.length}</b>}
        </button>
      </div>

      <div className="filter-bar" role="group" aria-label="Filters">
        {shownFields(values).map(field => (
          <FieldControl key={field.key} field={field} value={values[field.key] ?? ''} onChange={value => onChange(clean({ ...values, [field.key]: value }))} />
        ))}
        <SortControl options={sortOptions} value={values.sort} onChange={sort => onChange({ ...values, sort })} />
      </div>

      {active.length > 0 && (
        <ul className="filter-chips" aria-label="Active filters">
          {active.map(field => (
            <li key={field.key}>
              <button type="button" onClick={() => onChange(clean({ ...values, [field.key]: '' }))} aria-label={`Remove filter ${chipText(field)}`}>
                {chipText(field)} <X aria-hidden="true" />
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="filter-clear" onClick={clearAll}>Clear all</button>
          </li>
        </ul>
      )}

      {summary && <p className="filter-summary" role="status">{summary}</p>}

      {sheetOpen && (
        <FilterSheet
          values={values}
          sortOptions={sortOptions}
          shownFields={shownFields}
          clean={clean}
          onApply={next => {
            onChange(next)
            setSheetOpen(false)
          }}
          onClose={() => setSheetOpen(false)}
          fields={fields}
        />
      )}
    </div>
  )
}

function FieldControl({ field, value, onChange }: { field: FilterField; value: string; onChange: (value: string) => void }) {
  if (field.type === 'date') {
    return (
      <label>
        {field.label}
        <input type="date" value={value} onChange={e => onChange(e.target.value)} />
      </label>
    )
  }
  return (
    <label>
      {field.label}
      <select value={value} onChange={e => onChange(e.target.value)}>
        <option value="">{field.allLabel ?? 'All'}</option>
        {field.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}

function SortControl({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  return (
    <label className="filter-sort">
      Sort by
      <select value={value} onChange={e => onChange(e.target.value)}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}

type SheetProps = {
  fields: FilterField[]
  values: FilterValues
  sortOptions: { value: string; label: string }[]
  shownFields: (values: FilterValues) => FilterField[]
  clean: (values: FilterValues) => FilterValues
  onApply: (values: FilterValues) => void
  onClose: () => void
}

/** Choices here are a draft until Apply filters is pressed. */
function FilterSheet({ fields, values, sortOptions, shownFields, clean, onApply, onClose }: SheetProps) {
  const [draft, setDraft] = useState(values)
  const headingId = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  }, [onClose])

  // Once per opening: focus the sheet, stop the page behind it scrolling, and hand focus back on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    heading.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close.current()
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      opener?.focus()
    }
  }, [])

  return (
    <div className="sheet-backdrop" onClick={event => event.target === event.currentTarget && onClose()}>
      <section className="filter-sheet" role="dialog" aria-modal="true" aria-labelledby={headingId}>
        <header>
          <h2 id={headingId} ref={heading} tabIndex={-1}>Filter and sort</h2>
          <button type="button" className="close-button" onClick={onClose} aria-label="Close"><X /></button>
        </header>
        <div className="filter-sheet-body">
          {shownFields(draft).map(field => (
            <FieldControl key={field.key} field={field} value={draft[field.key] ?? ''} onChange={value => setDraft(d => clean({ ...d, [field.key]: value }))} />
          ))}
          <SortControl options={sortOptions} value={draft.sort} onChange={sort => setDraft(d => ({ ...d, sort }))} />
        </div>
        <footer>
          <button type="button" className="secondary-button" onClick={() => setDraft(d => ({ ...Object.fromEntries(fields.map(f => [f.key, ''])), sort: d.sort }))}>Clear all</button>
          <button type="button" className="primary-button" onClick={() => onApply(clean(draft))}>Apply filters</button>
        </footer>
      </section>
    </div>
  )
}
