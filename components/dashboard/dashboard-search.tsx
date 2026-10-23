'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SearchInput } from '@/components/shared/search-input'

/** Large search bar on the overview page; submitting jumps to the filtered students list. */
export function DashboardSearch() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  return (
    <SearchInput
      variant="hero"
      value={query}
      onChange={setQuery}
      placeholder="Search for a student by name or admission number..."
      onSubmit={() => router.push(`/dashboard/students${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`)}
    />
  )
}
