import Link from 'next/link'
import { BursaryTag } from '@/components/bursaries/bursary-tag'
import { DataTable, type Column } from '@/components/shared/data-table'
import { PersonCell } from '@/components/shared/person-cell'
import { naira } from '@/lib/format'
import type { Student } from '@/lib/types'

const columns: Column<Student>[] = [
  {
    key: 'student',
    header: 'Student',
    cell: s => (
      <div className="student-cell-stack">
        <PersonCell name={s.name} detail={s.admission} bold />
        {s.bursary && <BursaryTag bursary={s.bursary} />}
      </div>
    ),
  },
  { key: 'admission', header: 'Admission number', cell: s => s.admission },
  { key: 'class', header: 'Class', cell: s => s.className },
  { key: 'guardian', header: 'Guardian', cell: s => s.guardian?.name ?? '—' },
  { key: 'fees', header: 'Total fees', cell: s => naira(s.fees) },
  { key: 'paid', header: 'Paid', cell: s => naira(s.paid) },
  { key: 'outstanding', header: 'Outstanding', cell: s => <strong>{naira(Math.max(s.fees - s.paid, 0))}</strong> },
  { key: 'status', header: 'Status', cell: s => <span className={`status ${s.status.toLowerCase().replace(' ', '-')}`}>{s.status}</span> },
  { key: 'action', header: '', cell: s => <Link prefetch={false} href={`/dashboard/students/${s.id}`} className="view-button">View</Link> },
]

export function StudentTable({ students }: { students: Student[] }) {
  return <DataTable className="card" columns={columns} rows={students} getRowKey={s => s.id} />
}
