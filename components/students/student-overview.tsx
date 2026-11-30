import { Plus } from 'lucide-react'
import { Card } from '@/components/shared/card'
import { DataTable, type Column } from '@/components/shared/data-table'
import { EmptyState } from '@/components/shared/empty-state'
import { PaymentProgress } from '@/components/students/payment-progress'
import { naira, nairaDiscount, nairaOrDash } from '@/lib/format'
import type { FeeBreakdown, FeeBreakdownRow } from '@/lib/student-finance'
import type { StudentRecord } from '@/lib/types'

type Props = {
  student: StudentRecord
  breakdown: FeeBreakdown | null
  paid: number
  session: string
  term: string
  /** Omit to hide the button, for roles that cannot add adjustments. */
  onAddAdjustment?: () => void
  /** Shown first in the side column, e.g. the bursary card. */
  aside?: React.ReactNode
}

export function StudentOverview({ student, breakdown, paid, session, term, onAddAdjustment, aside }: Props) {
  const { guardian } = student
  const guardianRows: [string, string | undefined][] = guardian
    ? [
        ['Guardian Name', guardian.name],
        ['Relationship', guardian.relationship],
        ['Phone Number', guardian.phone],
        ['Email', guardian.email],
        ['Address', guardian.address],
      ]
    : [['Guardian Name', 'None recorded']]

  return (
    <div className="profile-overview">
      <div className="profile-column">
        <Card title="Fee Breakdown" description={breakdown ? `${breakdown.className} · ${term}, ${session}` : `${term}, ${session}`}>
          {breakdown ? (
            <>
              <FeeBreakdownTable breakdown={breakdown} />
              {onAddAdjustment && (
                <button className="secondary-button profile-adjust" onClick={onAddAdjustment}>
                  <Plus /> Add Fee Adjustment
                </button>
              )}
            </>
          ) : (
            <EmptyState title="Not enrolled" description={`${student.name} has no class assigned for ${session}.`} />
          )}
        </Card>
      </div>
      <div className="profile-column">
        {aside}
        <Card title="Payment Progress" description={`${term}, ${session}`}>
          <PaymentProgress paid={paid} total={breakdown?.total ?? 0} />
        </Card>
        <Card title="Guardian Information">
          <dl className="info-list">
            {guardianRows
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div className="info-row" key={label}>
                  <dt>{label}</dt>
                  <dd>{label === 'Email' ? <a href={`mailto:${value}`}>{value}</a> : label === 'Phone Number' ? <a href={`tel:${value!.replace(/\s/g, '')}`}>{value}</a> : value}</dd>
                </div>
              ))}
          </dl>
        </Card>
      </div>
    </div>
  )
}

function FeeBreakdownTable({ breakdown }: { breakdown: FeeBreakdown }) {
  const { rows, hasAdjustments, standardTotal, adjustmentTotal, total } = breakdown

  // Without adjustments, the extra columns would be all dashes — show just item and amount.
  const columns: Column<FeeBreakdownRow>[] = hasAdjustments
    ? [
        { key: 'item', header: 'Fee Item', cell: r => r.item },
        { key: 'standard', header: 'Standard Amount', cell: r => nairaOrDash(r.standard) },
        { key: 'adjustment', header: 'Adjustment', cell: r => (r.adjustment ? `${nairaDiscount(r.adjustment)}${r.adjustmentLabel ? ` (${r.adjustmentLabel})` : ''}` : '—') },
        { key: 'pays', header: 'Student Pays', cell: r => (r.pays < 0 ? nairaDiscount(-r.pays) : naira(r.pays)) },
      ]
    : [
        { key: 'item', header: 'Fee Item', cell: r => r.item },
        { key: 'amount', header: 'Amount', cell: r => naira(r.standard) },
      ]

  const footer = hasAdjustments
    ? [<strong key="l">Total</strong>, <strong key="s">{naira(standardTotal)}</strong>, <strong key="a">{nairaDiscount(adjustmentTotal)}</strong>, <strong key="t">{naira(total)}</strong>]
    : [<strong key="l">Total</strong>, <strong key="t">{naira(total)}</strong>]

  return <DataTable className="fit-table wrap-table" columns={columns} rows={rows} getRowKey={r => r.item} footer={footer} />
}
