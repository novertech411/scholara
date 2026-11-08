import 'server-only'

import { allPayments, payments } from '@/lib/data/payments'
import { filterStudents, students } from '@/lib/data/students'
import { PAGE_SIZE, type PayableStudent, type PaymentPage, type PaymentReceipt } from '@/lib/payments/types'
import { getDemoStudentProfile } from '@/lib/students/demo'
import { getStudentFeeBreakdown } from '@/lib/student-finance'

export function listDemoPayments(page: number): PaymentPage {
  const from = (page - 1) * PAGE_SIZE
  return { rows: payments.slice(from, from + PAGE_SIZE), total: payments.length, page, pageSize: PAGE_SIZE }
}

export function getDemoReceipt(id: string): PaymentReceipt | null {
  const payment = allPayments.find(p => p.id === id)
  const profile = payment && getDemoStudentProfile(payment.studentId)
  if (!payment || !profile) return null

  const termFees = getStudentFeeBreakdown(profile, payment.session, payment.term)?.total ?? 0
  const before = profile.payments
    .filter(p => p.session === payment.session && p.term === payment.term)
    .filter(p => p.date < payment.date || (p.date === payment.date && p.receipt < payment.receipt))
    .reduce((sum, p) => sum + p.amount, 0)
  return { payment, termFees, paidToDate: before + payment.amount, balanceBefore: Math.max(termFees - before, 0), balance: Math.max(termFees - before - payment.amount, 0) }
}

export const searchDemoStudents = (text: string): PayableStudent[] =>
  text.trim()
    ? filterStudents(students, text).map(s => ({ studentId: s.id, name: s.name, admission: s.admission, className: s.className, outstanding: Math.max(s.fees - s.paid, 0) }))
    : []
