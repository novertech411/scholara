'use client'

import { useState } from 'react'
import { GroupTable } from '@/components/groups/group-table'
import { Card } from '@/components/shared/card'
import { SearchInput } from '@/components/shared/search-input'
import type { GroupSummary } from '@/lib/groups/types'

/** The Groups page list, searchable by group name. A school has few groups, so it filters in the browser. */
export function GroupsList({ groups, canPay }: { groups: GroupSummary[]; canPay: boolean }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = q ? groups.filter(g => `${g.name} ${g.description ?? ''}`.toLowerCase().includes(q)) : groups

  return (
    <>
      <div className="toolbar group-search">
        <SearchInput value={query} onChange={setQuery} placeholder="Search groups by name" />
      </div>
      {q && <p className="filter-summary" role="status">Showing {shown.length} of {groups.length} groups</p>}
      {shown.length ? (
        <GroupTable groups={shown} canPay={canPay} />
      ) : (
        <Card><p className="picker-empty">No group matches that search.</p></Card>
      )}
    </>
  )
}
