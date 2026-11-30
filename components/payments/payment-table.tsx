import Link from 'next/link'
import { DataTable, type Column } from '@/components/shared/data-table'
import { PersonCell } from '@/components/shared/person-cell'
import { formatDate, naira } from '@/lib/format'
import type { Payment } from '@/lib/types'

const allColumns: (Column<Payment> & { full?: boolean })[] = [
  {
    key: 'receipt',
    header: 'Receipt number',
    cell: p => (
      <span className="receipt-cell">
        <strong>{p.receipt}</strong>
        {p.groupName && <span className="badge upcoming-badge" title={`Part of a payment for ${p.groupName}`}>Group</span>}
      </span>
    ),
  },
  { key: 'student', header: 'Student', cell: p => <PersonCell name={p.student} detail={p.admission} /> },
  { key: 'class', header: 'Class', cell: p => p.className },
  { key: 'amount', header: 'Amount', cell: p => <strong>{naira(p.amount)}</strong> },
  { key: 'method', header: 'Method', cell: p => <span className="method"><i />{p.method}</span> },
  { key: 'date', header: 'Date', cell: p => formatDate(p.date) },
  { key: 'recordedBy', header: 'Recorded by', cell: p => p.recordedBy, full: true },
  { key: 'action', header: '', cell: p => <Link prefetch={false} href={`/dashboard/payments/${p.id}`} className="view-button">View</Link> },
]

/** `compact` hides secondary columns for use inside dashboard cards. */
export function PaymentTable({ payments, compact = false }: { payments: Payment[]; compact?: boolean }) {
  const columns = compact ? allColumns.filter(c => !c.full) : allColumns
  return <DataTable columns={columns} rows={payments} getRowKey={p => p.receipt} />
}
