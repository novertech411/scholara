import { TOTAL_FEES, type Enrollment, type FeeAdjustment, type FeeItem, type Payment, type PaymentStatus, type SessionOption } from '@/lib/types'

/*
 * Pure helpers for a student's money: what they owe, what they've paid and what's left.
 * They work on data passed in, so live and demo screens share them, and they must match
 * `term_student_balances` in 002_payment_groups.sql.
 */

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/** Everything needed to work out one student's balances. */
export type StudentFinanceData = {
  enrollments: Enrollment[]
  feeItems: FeeItem[]
  adjustments: FeeAdjustment[]
  /** Newest first. */
  payments: Payment[]
  sessions: SessionOption[]
}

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
export function getStudentFeeBreakdown(data: StudentFinanceData, session: string, term: string): FeeBreakdown | null {
  const enrollment = data.enrollments.find(e => e.session === session)
  if (!enrollment) return null

  const applied = data.adjustments.filter(a => a.session === session && a.term === term)
  const rows: FeeBreakdownRow[] = data.feeItems
    .filter(f => f.session === session && f.term === term)
    .map(f => {
      const matching = applied.filter(a => a.appliedTo === f.category)
      const adjustment = Math.min(sum(matching.map(a => a.amount)), f.amount)
      return { item: f.category, standard: f.amount, adjustment, adjustmentLabel: matching.map(a => a.type).join(', '), pays: f.amount - adjustment }
    })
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

export const getAmountPaid = (data: StudentFinanceData, session: string, term?: string) =>
  sum(data.payments.filter(p => p.session === session && (!term || p.term === term)).map(p => p.amount))

/** Assigned fees − adjustments − payments, for one term. */
export function getOutstandingBalance(data: StudentFinanceData, session: string, term: string) {
  const total = getStudentFeeBreakdown(data, session, term)?.total ?? 0
  return Math.max(total - getAmountPaid(data, session, term), 0)
}

export const getPaymentStatus = (fees: number, paid: number): PaymentStatus => (paid >= fees && fees > 0 ? 'Fully Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid')

/** Terms billed so far in a session: all of them once it is over, none before it starts. */
export function billedTerms(sessions: SessionOption[], session: string): string[] {
  const found = sessions.find(s => s.name === session)
  if (!found || found.status === 'Upcoming') return []
  if (found.status === 'Completed') return found.terms.map(t => t.name)
  const currentIndex = found.terms.findIndex(t => t.isCurrent)
  return found.terms.slice(0, currentIndex + 1).map(t => t.name)
}

export type EnrollmentHistoryRow = Enrollment & { feesAssigned: number; totalPaid: number; outstanding: number }

/** One row per session the student was enrolled in, newest first. Fees cover only terms billed so far. */
export function getEnrollmentHistory(data: StudentFinanceData): EnrollmentHistoryRow[] {
  return [...data.enrollments]
    .sort((a, b) => b.session.localeCompare(a.session))
    .map(e => {
      const feesAssigned = sum(billedTerms(data.sessions, e.session).map(term => getStudentFeeBreakdown(data, e.session, term)?.total ?? 0))
      const totalPaid = getAmountPaid(data, e.session)
      return { ...e, feesAssigned, totalPaid, outstanding: Math.max(feesAssigned - totalPaid, 0) }
    })
}
