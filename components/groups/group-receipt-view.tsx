import Link from 'next/link'
import { Check } from 'lucide-react'
import { DownloadGroupReceiptButton } from '@/components/groups/download-group-receipt-button'
import { Card } from '@/components/shared/card'
import { PrintButton } from '@/components/shared/print-button'
import { DataTable, type Column } from '@/components/shared/data-table'
import { formatDate, formatDateTime, naira } from '@/lib/format'
import type { GroupReceipt } from '@/lib/groups/types'

type Allocation = GroupReceipt['allocations'][number]

const columns: Column<Allocation>[] = [
  { key: 'student', header: 'Student', cell: a => <strong>{a.name}</strong> },
  { key: 'class', header: 'Class', cell: a => a.className ?? '—' },
  { key: 'amount', header: 'Amount allocated', cell: a => <strong>{naira(a.amount)}</strong> },
  { key: 'before', header: 'Balance before', cell: a => naira(a.balanceBefore) },
  { key: 'after', header: 'Balance after', cell: a => naira(a.balanceAfter) },
]

export function GroupReceiptView({ receipt, justRecorded }: { receipt: GroupReceipt; justRecorded: boolean }) {
  const details: [string, React.ReactNode][] = [
    ['Group', receipt.groupId ? <Link key="group" href={`/dashboard/groups/${receipt.groupId}`}>{receipt.groupName}</Link> : receipt.groupName],
    ['Payment date', formatDate(receipt.date)],
    ['Payment method', receipt.method],
    ['Reference number', receipt.reference],
    ...(receipt.transactionReference ? [['Bank reference', receipt.transactionReference] as [string, string]] : []),
    ['Session & term', `${receipt.term}, ${receipt.session}`],
    ...(receipt.notes ? [['Note', receipt.notes] as [string, string]] : []),
  ]

  return (
    <div className="payment-detail print-area">
      {justRecorded && <div className="profile-notice no-print" role="status"><Check /> Payment recorded. Every student's balance has been updated.</div>}
      <div className="detail-header">
        <div>
          <h2>{receipt.groupName}</h2>
          <p>Group receipt {receipt.reference}</p>
        </div>
        <div className="receipt-actions no-print">
          <PrintButton />
          <DownloadGroupReceiptButton receipt={receipt} />
        </div>
      </div>

      <Card title="Payment details" className="group-section">
        <dl className="info-list">
          {details.map(([label, value]) => (
            <div className="info-row" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card title="Breakdown by student" className="group-section">
        <DataTable className="totals-inline" columns={columns} rows={receipt.allocations} getRowKey={a => a.studentId} footer={['Total amount paid', '', <strong key="total">{naira(receipt.total)}</strong>, '', '']} />
        <p className="receipt-recorded">Recorded by <strong>{receipt.recordedBy}</strong> on {formatDateTime(receipt.recordedAt)}</p>
      </Card>
    </div>
  )
}
