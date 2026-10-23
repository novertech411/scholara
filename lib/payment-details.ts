import { allPayments } from '@/lib/data/payments'
import { getStudentFeeBreakdown, getStudentPayments } from '@/lib/student-finance'
import type { Payment, StudentRecord } from '@/lib/types'

export const getPayment = (id: string) => allPayments.find(p => p.id === id)

/** Fees, paid-to-date (up to and including this payment) and remaining balance for the payment's term. */
export function getBalanceAfterPayment(student: StudentRecord, payment: Payment) {
  const termFees = getStudentFeeBreakdown(student, payment.session, payment.term)?.total ?? 0
  const upToThis = (p: Payment) => p.date < payment.date || (p.date === payment.date && p.receipt <= payment.receipt)
  const paidToDate = getStudentPayments(student.id, payment.session, payment.term)
    .filter(upToThis)
    .reduce((sum, p) => sum + p.amount, 0)
  return { termFees, paidToDate, balance: Math.max(termFees - paidToDate, 0) }
}
