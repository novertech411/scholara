import { CircleDollarSign, Receipt, WalletCards, FileText } from 'lucide-react'
import { StatCard } from '@/components/shared/stat-card'
import { formatDate, naira } from '@/lib/format'
import type { Payment } from '@/lib/types'

type Props = { totalFees: number; adjustmentTotal: number; paid: number; outstanding: number; payments: Payment[] }

export function StudentSummaryCards({ totalFees, adjustmentTotal, paid, outstanding, payments }: Props) {
  const percent = totalFees ? Math.round((paid / totalFees) * 100) : 0
  return (
    <div className="profile-stats">
      <StatCard icon={<FileText />} label="Total Fees" value={naira(totalFees)} note={adjustmentTotal ? `After ${naira(adjustmentTotal)} in adjustments` : 'Standard class fees'} tone="lavender" />
      <StatCard icon={<CircleDollarSign />} label="Amount Paid" value={naira(paid)} note={`${percent}% of fees this term`} tone="mint" />
      <StatCard icon={<WalletCards />} label="Outstanding Balance" value={naira(outstanding)} note={outstanding ? 'Still owed this term' : 'Nothing owed this term'} tone="peach" />
      <StatCard icon={<Receipt />} label="Payments Made" value={String(payments.length)} note={payments[0] ? `Last on ${formatDate(payments[0].date)}` : 'No payments yet'} tone="blue" />
    </div>
  )
}
