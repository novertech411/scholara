import { Avatar } from '@/components/shared/avatar'
import { naira } from '@/lib/format'
import type { Student } from '@/lib/types'

export function OutstandingList({ students }: { students: Student[] }) {
  return students.map(s => (
    <div className="outstanding-row" key={s.id}>
      <Avatar name={s.name} size="small" />
      <div>
        <strong>{s.name}</strong>
        <span>{s.className}</span>
      </div>
      <b>{naira(s.fees - s.paid)}</b>
    </div>
  ))
}
