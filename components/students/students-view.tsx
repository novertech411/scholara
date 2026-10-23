'use client'

import { useMemo, useState } from 'react'
import { Plus, SlidersHorizontal } from 'lucide-react'
import { PageHeading } from '@/components/shared/page-heading'
import { SearchInput } from '@/components/shared/search-input'
import { StudentTable } from '@/components/students/student-table'
import { filterStudents, students } from '@/lib/data/students'

export function StudentsView({ initialQuery = '' }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery)
  const filtered = useMemo(() => filterStudents(students, query), [query])
  return (
    <section className="page-section">
      <PageHeading
        title="Students"
        description="Manage student records and fee status."
        actions={<button className="primary-button"><Plus /> Add Student</button>}
      />
      <div className="toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="Search by name or admission number" />
        <button className="filter-button"><SlidersHorizontal /> Filters</button>
      </div>
      <StudentTable students={filtered} />
    </section>
  )
}
