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

export type PaymentPage = { rows: Payment[]; total: number; page: number; pageSize: number }

export const PAGE_SIZE = 50
