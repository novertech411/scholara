import Link from 'next/link'
import { DataTable, type Column } from '@/components/shared/data-table'
import { formatDate, naira } from '@/lib/format'
import type { GroupPaymentSummary } from '@/lib/groups/types'

const columns: Column<GroupPaymentSummary>[] = [
  { key: 'reference', header: 'Reference', cell: p => <strong>{p.reference}</strong> },
  { key: 'group', header: 'Group', cell: p => p.groupName },
  { key: 'students', header: 'Students', cell: p => p.studentCount },
  { key: 'total', header: 'Total paid', cell: p => <strong>{naira(p.total)}</strong> },
  { key: 'method', header: 'Method', cell: p => <span className="method"><i />{p.method}</span> },
  { key: 'date', header: 'Date', cell: p => formatDate(p.date) },
  { key: 'recordedBy', header: 'Recorded by', cell: p => p.recordedBy },
  { key: 'action', header: '', cell: p => <Link href={`/dashboard/payments/group/${p.id}`} className="view-button" aria-label={`View receipt ${p.reference}`}>View</Link> },
]

/** `hideGroup` drops the group column on a page that is already about one group. */
export function GroupPaymentTable({ payments, hideGroup = false }: { payments: GroupPaymentSummary[]; hideGroup?: boolean }) {
  return <DataTable className="card wrap-table" columns={hideGroup ? columns.filter(c => c.key !== 'group') : columns} rows={payments} getRowKey={p => p.id} />
}
