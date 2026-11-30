import 'server-only'

import { termBursaries } from '@/lib/data/bursaries'
import { allPayments } from '@/lib/data/payments'
import { filterStudents, students } from '@/lib/data/students'
import { PAGE_SIZE, type PayableStudent, type PaymentFilters, type PaymentPage, type PaymentReceipt } from '@/lib/payments/types'
import { getDemoStudentProfile } from '@/lib/students/demo'
import { getOutstandingBalance, getStudentFeeBreakdown } from '@/lib/student-finance'
import type { Payment } from '@/lib/types'

const methodValues: Record<string, string> = { 'Bank Transfer': 'bank_transfer', 'Bank Deposit': 'bank_deposit' }

/** What the student still owes for the payment's term today, like `term_outstanding` in payment_list_rows. */
function termOutstanding(payment: Payment) {
  const profile = getDemoStudentProfile(payment.studentId)
  return profile ? getOutstandingBalance(profile, payment.session, payment.term) : 0
}

/** Same orders as `paymentOrders` in queries.ts. */
const demoOrders: Record<string, (a: Payment, b: Payment) => number> = {
  date_desc: (a, b) => b.date.localeCompare(a.date) || b.receipt.localeCompare(a.receipt),
  date_asc: (a, b) => a.date.localeCompare(b.date) || a.receipt.localeCompare(b.receipt),
  amount_desc: (a, b) => b.amount - a.amount || b.date.localeCompare(a.date),
  amount_asc: (a, b) => a.amount - b.amount || b.date.localeCompare(a.date),
  name: (a, b) => a.student.localeCompare(b.student) || b.date.localeCompare(a.date),
}

/** Every payment ever recorded, as live mode lists them. Demo ids for periods are names: 's:2026/2027' or 't:2026/2027|First Term'. */
export function listDemoPayments(filters: PaymentFilters): PaymentPage {
  const words = filters.q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matches = allPayments
    .filter(p => words.every(w => `${p.student} ${p.admission} ${p.receipt} ${p.reference}`.toLowerCase().includes(w)))
    .filter(p => !filters.className || p.className === filters.className)
    .filter(p => !filters.bursaryType || termBursaries.some(b => b.studentId === p.studentId && b.session === p.session && b.term === p.term && b.typeId === filters.bursaryType))
    .filter(p => !filters.method || methodValues[p.method] === filters.method)
    .filter(p => !filters.type || (filters.type === 'group') === Boolean(p.groupName))
    .filter(p => (!filters.from || p.date >= filters.from) && (!filters.to || p.date <= filters.to))
    .filter(p => !filters.period || filters.period === `s:${p.session}` || filters.period === `t:${p.session}|${p.term}`)
    .filter(p => !filters.status || (filters.status === 'paid') === (termOutstanding(p) === 0))
    .sort(demoOrders[filters.sort] ?? demoOrders.date_desc)
  const from = (filters.page - 1) * PAGE_SIZE
  return { rows: matches.slice(from, from + PAGE_SIZE), total: matches.length, allTotal: allPayments.length, page: filters.page, pageSize: PAGE_SIZE }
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
