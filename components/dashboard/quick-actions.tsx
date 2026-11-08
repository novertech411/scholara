import Link from 'next/link'
import { BarChart3, ChevronRight, Receipt, Users } from 'lucide-react'
import { RecordPaymentButton } from '@/components/payments/record-payment-button'

export function QuickActions({ canRecord, canAddStudent }: { canRecord: boolean; canAddStudent: boolean }) {
  return (
    <section className="quick-actions">
      <h3>Quick actions</h3>
      {canRecord && (
        <RecordPaymentButton className="">
          <Receipt /> Record a payment <ChevronRight />
        </RecordPaymentButton>
      )}
      {canAddStudent && <Link href="/dashboard/students?add=1"><Users /> Add a student <ChevronRight /></Link>}
      <Link href="/dashboard/reports"><BarChart3 /> View reports <ChevronRight /></Link>
    </section>
  )
}
