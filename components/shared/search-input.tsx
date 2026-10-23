'use client'

import { Search } from 'lucide-react'

type SearchInputProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** `box` is the compact toolbar search, `hero` the large dashboard search bar. */
  variant?: 'box' | 'hero'
  onSubmit?: () => void
}

export function SearchInput({ value, onChange, placeholder = 'Search…', variant = 'box', onSubmit }: SearchInputProps) {
  return (
    <form
      className={variant === 'hero' ? 'dashboard-search' : 'search-box'}
      role="search"
      onSubmit={event => {
        event.preventDefault()
        onSubmit?.()
      }}
    >
      <Search />
      <input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </form>
  )
}
