import { PaymentTable } from '@/components/payments/payment-table'
import { RecordPaymentButton } from '@/components/payments/record-payment-button'
import { PageHeading } from '@/components/shared/page-heading'
import { payments } from '@/lib/data/payments'

export default function PaymentsPage() {
  return (
    <section className="page-section">
      <PageHeading title="Payments" description="Every fee payment recorded by your team." actions={<RecordPaymentButton />} />
      <PaymentTable payments={payments} />
    </section>
  )
}
