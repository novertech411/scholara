'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Plus } from 'lucide-react'
import { Modal } from '@/components/shared/modal'
import { SearchInput } from '@/components/shared/search-input'
import { naira } from '@/lib/format'
import { addGroupMember } from '@/lib/groups/actions'
import type { AvailableStudent } from '@/lib/groups/types'

const MAX_RESULTS = 30

export function AddStudentModal({ groupId, students, onClose }: { groupId: string; students: AvailableStudent[]; onClose: () => void }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [addingId, setAddingId] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    const found = q ? students.filter(s => `${s.name} ${s.admission} ${s.className ?? ''}`.toLowerCase().includes(q)) : students
    return found.slice(0, MAX_RESULTS)
  }, [query, students])

  const add = (studentId: string) => {
    setError('')
    setAddingId(studentId)
    startTransition(async () => {
      const result = await addGroupMember(groupId, studentId)
      if (!result.ok) {
        setError(result.error)
        setAddingId(null)
        return
      }
      router.refresh()
      onClose()
    })
  }

  return (
    <Modal title="Add a student" description="Only students who are not in a group are listed. Search by name, class or admission number." onClose={pending ? () => {} : onClose}>
      <div className="student-picker">
        <SearchInput value={query} onChange={setQuery} placeholder="Search students" />
        {error && <p className="form-error" role="alert">{error}</p>}
        {matches.length === 0 ? (
          <p className="picker-empty">{students.length ? 'No student matches that search.' : 'Every student is already in a group.'}</p>
        ) : (
          <ul className="picker-list">
            {matches.map(s => (
              <li key={s.studentId}>
                <button type="button" onClick={() => add(s.studentId)} disabled={pending}>
                  <span>
                    <strong>{s.name}</strong>
                    <small>{s.admission}{s.className ? ` · ${s.className}` : ''} · Owes {naira(s.outstanding)}</small>
                  </span>
                  {addingId === s.studentId ? <Loader2 className="spin" /> : <Plus />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}
