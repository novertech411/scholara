import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { ArrowLeft } from 'lucide-react'
import { PaymentDetail } from '@/components/payments/payment-detail'
import { requireStaffOrDemo } from '@/lib/auth'
import { isUuid } from '@/lib/groups/queries'
import { getDemoReceipt } from '@/lib/payments/demo'
import { getPaymentReceipt } from '@/lib/payments/queries'
import '@/components/students/student-profile.css'
import '@/components/payments/payment-detail.css'

type Props = {
  params: Promise<{ id: string }>
  /** `?from=student` when opened from a student's profile, so "back" returns there. */
  searchParams: Promise<{ from?: string }>
}

const loadReceipt = cache(async (id: string) => {
  const staff = await requireStaffOrDemo()
  if (!staff) return getDemoReceipt(id)
  return isUuid(id) ? getPaymentReceipt(staff.schoolId, id) : null
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const receipt = await loadReceipt((await params).id)
  return { title: receipt ? `Receipt ${receipt.payment.receipt} · Payments` : 'Payment not found' }
}

export default async function PaymentPage({ params, searchParams }: Props) {
  const [{ id }, { from }, staff] = await Promise.all([params, searchParams, requireStaffOrDemo()])
  const receipt = await loadReceipt(id)
  if (!receipt) notFound()

  const { payment } = receipt
  const student = { id: payment.studentId, name: payment.student, admission: payment.admission }
  const back = from === 'student' ? { href: `/dashboard/students/${student.id}`, label: `Back to ${student.name}` } : { href: '/dashboard/payments', label: 'Back to Payments' }

  return (
    <section className="page-section">
      <Link href={back.href} className="back-link">
        <ArrowLeft /> {back.label}
      </Link>
      <PaymentDetail payment={payment} student={student} balance={receipt} generatedBy={staff?.name} />
    </section>
  )
}
