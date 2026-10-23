export type PaymentStatus = 'Fully Paid' | 'Partially Paid' | 'Unpaid'

export type EnrollmentStatus = 'Active' | 'Completed' | 'Withdrawn' | 'Transferred'

export type Guardian = {
  name: string
  relationship: 'Father' | 'Mother' | 'Guardian'
  phone: string
  email?: string
  address?: string
}

/** A student as stored. Fee totals are derived — see `Student`. */
export type StudentRecord = {
  id: string
  name: string
  admission: string
  className: string
  enrollmentStatus: EnrollmentStatus
  guardian: Guardian
}

/** A student with fee totals for the current session and term. */
export type Student = StudentRecord & {
  fees: number
  paid: number
  status: PaymentStatus
}

export type Payment = {
  id: string
  receipt: string
  studentId: string
  student: string
  admission: string
  className: string
  amount: number
  method: string
  /** ISO date, e.g. 2026-09-18 */
  date: string
  reference: string
  recordedBy: string
  session: string
  term: string
}

export type Enrollment = {
  studentId: string
  session: string
  className: string
  status: EnrollmentStatus
}

export const adjustmentTypes = ['Scholarship', 'Sibling Discount', 'Bursary', 'Other'] as const
export type AdjustmentType = (typeof adjustmentTypes)[number]

export const TOTAL_FEES = 'Total Fees'

export type FeeAdjustment = {
  id: string
  studentId: string
  type: AdjustmentType
  /** Positive number = discount. */
  amount: number
  reason: string
  /** A fee category name, or `TOTAL_FEES`. */
  appliedTo: string
  session: string
  term: string
}

export type FeeCategory = { id: number; name: string; description: string; active: boolean }

export type SchoolClass = { id: number; name: string; code: string; level: string; students: number; active: boolean }

export type AcademicSession = { name: string; period: string; status: 'Completed' | 'Current' | 'Upcoming' }
