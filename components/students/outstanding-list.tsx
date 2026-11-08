import Link from 'next/link'
import { Avatar } from '@/components/shared/avatar'
import type { OwingStudent } from '@/lib/dashboard/types'
import { naira } from '@/lib/format'

export function OutstandingList({ students }: { students: OwingStudent[] }) {
  return students.map(s => (
    <Link prefetch={false} href={`/dashboard/students/${s.id}`} className="outstanding-row" key={s.id}>
      <Avatar name={s.name} size="small" />
      <div>
        <strong>{s.name}</strong>
        <span>{s.className}</span>
      </div>
      <b>{naira(s.amount)}</b>
    </Link>
  ))
}
