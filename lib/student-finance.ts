import { enrollments } from '@/lib/data/enrollments'
import { feeAdjustments } from '@/lib/data/fee-adjustments'
import { getClassFees } from '@/lib/data/fee-structure'
import { allPayments } from '@/lib/data/payments'
import { billedTerms } from '@/lib/data/school'
import { TOTAL_FEES, type Enrollment, type FeeAdjustment, type PaymentStatus, type StudentRecord } from '@/lib/types'

/*
 * Pure helpers for a student's money: what they owe, what they've paid and what's left.
 * Adjustments are passed in so callers can include unsaved, locally-added ones.
 */

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

export const getEnrollment = (studentId: string, session: string) =>
  enrollments.find(e => e.studentId === studentId && e.session === session)

export const getStudentAdjustments = (studentId: string, session: string, term: string, adjustments: FeeAdjustment[] = feeAdjustments) =>
  adjustments.filter(a => a.studentId === studentId && a.session === session && a.term === term)

export type FeeBreakdownRow = {
  item: string
  standard: number
  adjustment: number
  /** e.g. "Sibling Discount"; joined when several apply to the same item. */
  adjustmentLabel: string
  pays: number
}

export type FeeBreakdown = {
  className: string
  rows: FeeBreakdownRow[]
  standardTotal: number
  adjustmentTotal: number
  total: number
  hasAdjustments: boolean
}

/** The student's fee items for a session/term after adjustments, or `null` if not enrolled that session. */
export function getStudentFeeBreakdown(student: StudentRecord, session: string, term: string, adjustments?: FeeAdjustment[]): FeeBreakdown | null {
  const enrollment = getEnrollment(student.id, session)
  if (!enrollment) return null

  const applied = getStudentAdjustments(student.id, session, term, adjustments)
  const rowFor = (item: string, standard: number): FeeBreakdownRow => {
    const matching = applied.filter(a => a.appliedTo === item)
    const adjustment = Math.min(sum(matching.map(a => a.amount)), standard || Infinity)
    return { item, standard, adjustment, adjustmentLabel: matching.map(a => a.type).join(', '), pays: standard - adjustment }
  }

  const rows = getClassFees(enrollment.className, session).map(f => rowFor(f.category, f.amount))
  const standardTotal = sum(rows.map(r => r.standard))

  // Adjustments against the whole bill get their own line, capped so the total never goes negative.
  const wholeBill = applied.filter(a => a.appliedTo === TOTAL_FEES)
  if (wholeBill.length) {
    const remaining = standardTotal - sum(rows.map(r => r.adjustment))
    const adjustment = Math.min(sum(wholeBill.map(a => a.amount)), remaining)
    rows.push({ item: 'Whole-bill adjustment', standard: 0, adjustment, adjustmentLabel: wholeBill.map(a => a.type).join(', '), pays: -adjustment })
  }

  const adjustmentTotal = sum(rows.map(r => r.adjustment))
  return { className: enrollment.className, rows, standardTotal, adjustmentTotal, total: standardTotal - adjustmentTotal, hasAdjustments: adjustmentTotal > 0 }
}

/** Payments for a student, newest first. Omit `session`/`term` for all of them. */
export const getStudentPayments = (studentId: string, session?: string, term?: string) =>
  allPayments.filter(p => p.studentId === studentId && (!session || p.session === session) && (!term || p.term === term))

export const getAmountPaid = (studentId: string, session: string, term?: string) => sum(getStudentPayments(studentId, session, term).map(p => p.amount))

/** Assigned fees − adjustments − payments, for one term. */
export function getOutstandingBalance(student: StudentRecord, session: string, term: string, adjustments?: FeeAdjustment[]) {
  const total = getStudentFeeBreakdown(student, session, term, adjustments)?.total ?? 0
  return Math.max(total - getAmountPaid(student.id, session, term), 0)
}

export const getPaymentStatus = (fees: number, paid: number): PaymentStatus => (paid >= fees && fees > 0 ? 'Fully Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid')

export type EnrollmentHistoryRow = Enrollment & { feesAssigned: number; totalPaid: number; outstanding: number }

/** One row per session the student was enrolled in, newest first. Fees cover only terms billed so far. */
export function getEnrollmentHistory(student: StudentRecord, adjustments?: FeeAdjustment[]): EnrollmentHistoryRow[] {
  return enrollments
    .filter(e => e.studentId === student.id)
    .sort((a, b) => b.session.localeCompare(a.session))
    .map(e => {
      const feesAssigned = sum(billedTerms(e.session).map(term => getStudentFeeBreakdown(student, e.session, term, adjustments)?.total ?? 0))
      const totalPaid = getAmountPaid(student.id, e.session)
      return { ...e, feesAssigned, totalPaid, outstanding: Math.max(feesAssigned - totalPaid, 0) }
    })
}
