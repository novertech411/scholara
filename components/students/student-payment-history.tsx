'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { DataTable, type Column } from '@/components/shared/data-table'
import { EmptyState } from '@/components/shared/empty-state'
import { PaymentHistoryExport } from '@/components/students/payment-history-export'
import { formatDate, naira } from '@/lib/format'
import type { Payment, SessionOption, StudentRecord } from '@/lib/types'

const columns: Column<Payment>[] = [
  { key: 'receipt', header: 'Receipt No.', cell: p => <strong>{p.receipt}</strong> },
  { key: 'amount', header: 'Amount', cell: p => <strong>{naira(p.amount)}</strong> },
  { key: 'method', header: 'Method', cell: p => <span className="method"><i />{p.method}</span> },
  { key: 'date', header: 'Date', cell: p => formatDate(p.date) },
  { key: 'reference', header: 'Reference', cell: p => p.reference || (p.groupName ? `Group: ${p.groupName}` : '—') },
  { key: 'recordedBy', header: 'Recorded By', cell: p => p.recordedBy },
  { key: 'action', header: 'Action', cell: p => <Link prefetch={false} href={`/dashboard/payments/${p.id}?from=student`} className="view-button">View</Link> },
]

const otherTermColumns: Column<Payment>[] = [{ key: 'period', header: 'Term', cell: p => `${p.term}, ${p.session}` }, ...columns]

type Props = {
  student: StudentRecord
  payments: Payment[]
  otherPayments: Payment[]
  allPayments: Payment[]
  session: string
  term: string
  sessions: SessionOption[]
  generatedBy?: string
}

export function StudentPaymentHistory({ student, payments, otherPayments, allPayments, session, term, sessions, generatedBy }: Props) {
  const [showOther, setShowOther] = useState(false)
  return (
    <div className="profile-column">
      <section className="card">
        <p className="period-context">
          Showing payments for <strong>{term}, {session}</strong>
        </p>
        {payments.length ? (
          <DataTable columns={columns} rows={payments} getRowKey={p => p.id} />
        ) : (
          <EmptyState title="No payments yet" description={`No payments recorded for this student in ${term}, ${session}`} />
        )}

        {otherPayments.length > 0 && (
          <>
            <button className="secondary-button profile-toggle" aria-expanded={showOther} onClick={() => setShowOther(v => !v)}>
              {showOther ? <ChevronUp /> : <ChevronDown />}
              {showOther ? 'Hide payments from other terms' : `View payments from other terms (${otherPayments.length})`}
            </button>
            {showOther && <DataTable columns={otherTermColumns} rows={otherPayments} getRowKey={p => p.id} />}
          </>
        )}
      </section>
      <PaymentHistoryExport student={student} payments={allPayments} session={session} sessions={sessions} generatedBy={generatedBy} />
    </div>
  )
}
