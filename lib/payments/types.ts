import type { FeeBreakdown } from '@/lib/student-finance'
import type { Payment } from '@/lib/types'

/** One payment and the balance as it stood when it was recorded. */
export type PaymentReceipt = {
  payment: Payment
  termFees: number
  paidToDate: number
  balanceBefore: number
  balance: number
}

export type PayableStudent = {
  studentId: string
  name: string
  admission: string
  className: string | null
  outstanding: number
}

/** What the Record Payment form shows once a student is chosen. */
export type PaymentContext = {
  student: PayableStudent
  session: string
  term: string
  breakdown: FeeBreakdown | null
  paid: number
}

export type PaymentPage = {
  rows: Payment[]
  /** Payments matching the filters. */
  total: number
  /** Every payment, before filters. Null when no row came back to read it from. */
  allTotal: number | null
  page: number
  pageSize: number
}

export const PAGE_SIZE = 50

export type PaymentFilters = {
  q: string
  className: string
  bursaryType: string
  /** '', 'paid' (nothing left to pay that term) or 'owing'. */
  status: string
  /** '', 'bank_transfer' or 'bank_deposit'. */
  method: string
  /** '', 'individual', or 'group' (this student's share of a group payment). */
  type: string
  /** ISO dates, inclusive. */
  from: string
  to: string
  /** '', 's:<session id>' for a whole session, or 't:<term id>'. */
  period: string
  sort: string
  page: number
}

export const paymentSorts = [
  { value: 'date_desc', label: 'Date (newest first)' },
  { value: 'date_asc', label: 'Date (oldest first)' },
  { value: 'amount_desc', label: 'Amount (highest first)' },
  { value: 'amount_asc', label: 'Amount (lowest first)' },
  { value: 'name', label: 'Student name (A to Z)' },
]

/** Every student with a payment has paid something, so "nothing paid" cannot occur here. */
export const paymentStatusOptions = [
  { value: 'paid', label: 'Term fully paid' },
  { value: 'owing', label: 'Term still owing' },
]

export const paymentTypeOptions = [
  { value: 'individual', label: 'Individual' },
  { value: 'group', label: 'Group' },
]

export const paymentMethodOptions = [
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'bank_deposit', label: 'Bank Deposit' },
]

const isoDate = (value: string | undefined) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : '')

/** Reads the Payments page's search params, ignoring anything unexpected. */
export function readPaymentFilters(params: Record<string, string | undefined>): PaymentFilters {
  const pick = (value: string | undefined, allowed: string[]) => (value && allowed.includes(value) ? value : '')
  return {
    q: params.q ?? '',
    className: params.class ?? '',
    bursaryType: params.btype ?? '',
    status: pick(params.status, paymentStatusOptions.map(o => o.value)),
    method: pick(params.method, paymentMethodOptions.map(o => o.value)),
    type: pick(params.type, paymentTypeOptions.map(o => o.value)),
    from: isoDate(params.from),
    to: isoDate(params.to),
    period: /^[st]:[\w-]+/.test(params.period ?? '') ? params.period! : '',
    sort: pick(params.sort, paymentSorts.map(s => s.value)) || 'date_desc',
    page: Math.max(Number.parseInt(params.page ?? '', 10) || 1, 1),
  }
}

export const hasPaymentFilters = (f: PaymentFilters) => Boolean(f.q.trim() || f.className || f.bursaryType || f.status || f.method || f.type || f.from || f.to || f.period)
