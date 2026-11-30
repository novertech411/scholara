import { bursaryDiscountText } from '@/lib/bursaries/format'
import { TOTAL_FEES, type Enrollment, type FeeAdjustment, type FeeItem, type Payment, type PaymentStatus, type SessionOption, type TermBursary } from '@/lib/types'

/*
 * Pure helpers for a student's money: what they owe, what they've paid and what's left.
 * They work on data passed in, so live and demo screens share them, and they must match
 * `term_student_balances` in 004_bursaries.sql. A bill is worked out in this order:
 *   1. fee-item adjustments, each capped at its item
 *   2. the term's bursary, off the standard amounts of the items it covers, capped at what is left
 *   3. whole-bill adjustments, capped at what is left
 */

/** Rounds to the kobo, so float noise like 291.65999… never makes a balance look smaller than it is. */
const money = (value: number) => Math.round(value * 100) / 100
const sum = (values: number[]) => money(values.reduce((total, value) => total + value, 0))

/** Everything needed to work out one student's balances. */
export type StudentFinanceData = {
  enrollments: Enrollment[]
  feeItems: FeeItem[]
  adjustments: FeeAdjustment[]
  /** The bursary each term had, if any. */
  termBursaries: TermBursary[]
  /** Newest first. */
  payments: Payment[]
  sessions: SessionOption[]
}

export type FeeBreakdownRow = {
  kind: 'item' | 'bursary' | 'whole-bill'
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
  /** Every discount: fee adjustments and the bursary. */
  adjustmentTotal: number
  total: number
  hasAdjustments: boolean
  /** The term's bursary and what it took off, or null if the term had none. */
  bursary: { name: string; discount: string; amount: number } | null
}

/** A bursary's discount on these fee items, before any cap. Percentages round to the kobo, as SQL's round(x, 2) does. */
export function bursaryAmount(bursary: Pick<TermBursary, 'mode' | 'value' | 'appliesTo' | 'itemIds'>, items: Pick<FeeItem, 'categoryId' | 'amount'>[]) {
  const base = sum(items.filter(f => bursary.appliesTo === 'all_fees' || bursary.itemIds.includes(f.categoryId)).map(f => f.amount))
  if (bursary.mode === 'fixed') return Math.min(bursary.value, base)
  return Math.round((Math.round(base * 100) * bursary.value) / 100) / 100
}

/** The student's fee items for a session/term after discounts, or `null` if not enrolled that session. */
export function getStudentFeeBreakdown(data: StudentFinanceData, session: string, term: string): FeeBreakdown | null {
  const enrollment = data.enrollments.find(e => e.session === session)
  if (!enrollment) return null

  const items = data.feeItems.filter(f => f.session === session && f.term === term)
  const applied = data.adjustments.filter(a => a.session === session && a.term === term)
  const rows: FeeBreakdownRow[] = items.map(f => {
    const matching = applied.filter(a => a.appliedTo === f.category)
    const adjustment = Math.min(sum(matching.map(a => a.amount)), f.amount)
    return { kind: 'item', item: f.category, standard: f.amount, adjustment, adjustmentLabel: matching.map(a => a.type).join(', '), pays: money(f.amount - adjustment) }
  })
  const standardTotal = sum(rows.map(r => r.standard))
  let remaining = money(standardTotal - sum(rows.map(r => r.adjustment)))

  // The bursary gets its own line, capped so the total never goes negative.
  const termBursary = data.termBursaries.find(b => b.session === session && b.term === term)
  let bursary: FeeBreakdown['bursary'] = null
  if (termBursary) {
    const amount = Math.min(bursaryAmount(termBursary, items), remaining)
    const discount = bursaryDiscountText(termBursary.mode, termBursary.value)
    bursary = { name: termBursary.name, discount, amount }
    // A fixed amount would only repeat the figure beside it, so only a percentage is labelled.
    rows.push({ kind: 'bursary', item: `Bursary: ${termBursary.name}`, standard: 0, adjustment: amount, adjustmentLabel: termBursary.mode === 'percentage' ? discount : '', pays: -amount })
    remaining = money(remaining - amount)
  }

  // Adjustments against the whole bill get their own line, capped the same way.
  const wholeBill = applied.filter(a => a.appliedTo === TOTAL_FEES)
  if (wholeBill.length) {
    const adjustment = Math.min(sum(wholeBill.map(a => a.amount)), remaining)
    rows.push({ kind: 'whole-bill', item: 'Whole-bill adjustment', standard: 0, adjustment, adjustmentLabel: wholeBill.map(a => a.type).join(', '), pays: -adjustment })
  }

  const adjustmentTotal = sum(rows.map(r => r.adjustment))
  return { className: enrollment.className, rows, standardTotal, adjustmentTotal, total: money(standardTotal - adjustmentTotal), hasAdjustments: adjustmentTotal > 0, bursary }
}

export const getAmountPaid = (data: StudentFinanceData, session: string, term?: string) =>
  sum(data.payments.filter(p => p.session === session && (!term || p.term === term)).map(p => p.amount))

/** Assigned fees − adjustments − payments, for one term. */
export function getOutstandingBalance(data: StudentFinanceData, session: string, term: string) {
  const total = getStudentFeeBreakdown(data, session, term)?.total ?? 0
  return Math.max(money(total - getAmountPaid(data, session, term)), 0)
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
      return { ...e, feesAssigned, totalPaid, outstanding: Math.max(money(feesAssigned - totalPaid), 0) }
    })
}
