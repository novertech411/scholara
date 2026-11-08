import Link from 'next/link'
import { CircleDollarSign, Receipt, WalletCards } from 'lucide-react'
import { DownloadReceiptButton } from '@/components/payments/download-receipt-button'
import { Card } from '@/components/shared/card'
import { StatCard } from '@/components/shared/stat-card'
import { PaymentProgress } from '@/components/students/payment-progress'
import { formatDate, naira } from '@/lib/format'
import type { Payment, StudentRecord } from '@/lib/types'

type Props = {
  payment: Payment
  student: Pick<StudentRecord, 'id' | 'name' | 'admission'>
  balance: { termFees: number; paidToDate: number; balance: number }
  generatedBy?: string
}

export function PaymentDetail({ payment, student, balance, generatedBy }: Props) {
  const details: [string, React.ReactNode][] = [
    ['Receipt number', payment.receipt],
    ['Amount', naira(payment.amount)],
    ['Payment date', formatDate(payment.date)],
    ['Method', payment.method],
    ['Reference', payment.reference || '—'],
    ...(payment.groupName ? [['Group payment', payment.groupName] as [string, string]] : []),
    ['Recorded by', payment.recordedBy],
    ['Session & term', `${payment.term}, ${payment.session}`],
  ]

  return (
    <div className="payment-detail">
      <div className="detail-header">
        <div>
          <h2>Receipt {payment.receipt}</h2>
          <p>
            {formatDate(payment.date)} · {payment.method} · {payment.term}, {payment.session}
          </p>
        </div>
        <DownloadReceiptButton payment={payment} student={student} balance={balance} generatedBy={generatedBy} />
      </div>

      <div className="profile-stats">
        <StatCard icon={<Receipt />} label="Amount Received" value={naira(payment.amount)} note={`Paid by ${payment.method.toLowerCase()}`} tone="mint" />
        <StatCard icon={<CircleDollarSign />} label="Term Fees" value={naira(balance.termFees)} note={`${payment.term}, ${payment.session}`} tone="lavender" />
        <StatCard icon={<WalletCards />} label="Paid to Date" value={naira(balance.paidToDate)} note="Including this payment" tone="blue" />
        <StatCard icon={<WalletCards />} label="Balance Remaining" value={naira(balance.balance)} note={balance.balance ? 'Still owed after this payment' : 'Term fully paid'} tone="peach" />
      </div>

      <div className="profile-overview">
        <Card title="Payment details">
          <dl className="info-list">
            {details.map(([label, value]) => (
              <div className="info-row" key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <div className="profile-column">
          <Card title="Student">
            <dl className="info-list">
              <div className="info-row"><dt>Name</dt><dd>{student.name}</dd></div>
              <div className="info-row"><dt>Admission no.</dt><dd>{student.admission}</dd></div>
              <div className="info-row"><dt>Class at payment</dt><dd>{payment.className}</dd></div>
            </dl>
            <Link href={`/dashboard/students/${student.id}`} className="secondary-button detail-link">View student profile</Link>
          </Card>
          <Card title="Term progress" description="Paid so far, including this payment">
            <PaymentProgress paid={balance.paidToDate} total={balance.termFees} />
          </Card>
        </div>
      </div>
    </div>
  )
}
