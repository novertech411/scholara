import { DataTable } from '@/components/shared/data-table'
import { EnrollmentBadge } from '@/components/students/enrollment-badge'
import { naira } from '@/lib/format'
import type { EnrollmentHistoryRow } from '@/lib/student-finance'

export function StudentAcademicHistory({ history, currentSession }: { history: EnrollmentHistoryRow[]; currentSession: string | undefined }) {
  const hasPriorArrears = (row: EnrollmentHistoryRow) => row.session !== currentSession && row.outstanding > 0
  const arrears = history.filter(hasPriorArrears).reduce((sum, row) => sum + row.outstanding, 0)

  return (
    <section className="card">
      {arrears > 0 && (
        <div className="history-alert" role="status">
          {naira(arrears)} is still unpaid from previous sessions. Highlighted rows show where.
        </div>
      )}
      <DataTable
        rows={history}
        getRowKey={row => row.session}
        getRowClassName={row => (hasPriorArrears(row) ? 'row-warning' : undefined)}
        columns={[
          { key: 'session', header: 'Session', cell: r => <strong>{r.session}</strong> },
          { key: 'class', header: 'Class', cell: r => r.className },
          { key: 'status', header: 'Status', cell: r => <EnrollmentBadge status={r.status} /> },
          { key: 'fees', header: 'Fees Assigned', cell: r => naira(r.feesAssigned) },
          { key: 'paid', header: 'Total Paid', cell: r => naira(r.totalPaid) },
          { key: 'outstanding', header: 'Outstanding', cell: r => <strong>{naira(r.outstanding)}</strong> },
        ]}
      />
      <p className="period-context table-note">Fees assigned include only the terms billed so far in each session.</p>
    </section>
  )
}
