import Link from 'next/link'
import { BarChart3, ChevronRight, Receipt, Users } from 'lucide-react'
import { RecordPaymentButton } from '@/components/payments/record-payment-button'

export function QuickActions() {
  return (
    <section className="quick-actions">
      <h3>Quick actions</h3>
      <RecordPaymentButton className="">
        <Receipt /> Record a payment <ChevronRight />
      </RecordPaymentButton>
      <Link href="/dashboard/students"><Users /> Add a student <ChevronRight /></Link>
      <Link href="/dashboard/reports"><BarChart3 /> View reports <ChevronRight /></Link>
    </section>
  )
}
