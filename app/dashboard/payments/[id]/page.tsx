import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { PaymentDetail } from '@/components/payments/payment-detail'
import { findStudent } from '@/lib/data/students'
import { getBalanceAfterPayment, getPayment } from '@/lib/payment-details'
import '@/components/students/student-profile.css'
import '@/components/payments/payment-detail.css'

type Props = {
  params: Promise<{ id: string }>
  /** `?from=student` when opened from a student's profile, so "back" returns there. */
  searchParams: Promise<{ from?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const payment = getPayment((await params).id)
  return { title: payment ? `Receipt ${payment.receipt} · Payments` : 'Payment not found' }
}

export default async function PaymentPage({ params, searchParams }: Props) {
  const [{ id }, { from }] = await Promise.all([params, searchParams])
  const payment = getPayment(id)
  const student = payment && findStudent(payment.studentId)
  if (!payment || !student) notFound()

  const back = from === 'student' ? { href: `/dashboard/students/${student.id}`, label: `Back to ${student.name}` } : { href: '/dashboard/payments', label: 'Back to Payments' }

  return (
    <section className="page-section">
      <Link href={back.href} className="back-link">
        <ArrowLeft /> {back.label}
      </Link>
      <PaymentDetail payment={payment} student={student} balance={getBalanceAfterPayment(student, payment)} />
    </section>
  )
}
