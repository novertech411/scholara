export type PaymentStatus = 'Fully Paid' | 'Partially Paid' | 'Unpaid'

export type EnrollmentStatus = 'Active' | 'Completed' | 'Withdrawn' | 'Transferred'

export type Guardian = {
  name: string
  relationship: string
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
  guardian: Guardian | null
}

/** A student with fee totals for the current session and term. */
export type Student = StudentRecord & {
  fees: number
  paid: number
  status: PaymentStatus
  /** The student's bursary right now, for the tag. */
  bursary?: BursaryTag | null
  groupName?: string | null
}

export type BursaryMode = 'percentage' | 'fixed'

export type BursaryAppliesTo = 'all_fees' | 'specific_items'

/** A student's or group's bursary as it stands now. */
export type BursaryTag = {
  typeId: string
  name: string
  mode: BursaryMode
  /** 50 means 50% for a percentage, ₦50 for a fixed amount. */
  value: number
  color: string
  /** `group` when inherited from the student's payment group. */
  source: 'individual' | 'group'
}

/**
 * The bursary as it applied in one term. Each term keeps its own copy, so removing or
 * editing a bursary never changes a term already billed. `itemIds` are fee category ids
 * (names in demo mode), used only when `appliesTo` is `specific_items`.
 */
export type TermBursary = {
  session: string
  term: string
  name: string
  mode: BursaryMode
  value: number
  appliesTo: BursaryAppliesTo
  itemIds: string[]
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
  /** Set when this payment was part of a group payment. */
  groupName?: string | null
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

/** One fee charged to a student's class for one term. */
export type FeeItem = { session: string; term: string; categoryId: string; category: string; amount: number }

export const termNames = ['First Term', 'Second Term', 'Third Term'] as const

export type TermOption = { id: string; name: string; startDate: string; endDate: string; isCurrent: boolean }

/** A session and its terms, oldest session first. Ids are UUIDs live and names in demo mode. */
export type SessionOption = {
  id: string
  name: string
  startDate: string
  endDate: string
  isCurrent: boolean
  status: 'Completed' | 'Current' | 'Upcoming'
  terms: TermOption[]
}

export type CurrentPeriod = { session: string; term: string } | null

export type Periods = { sessions: SessionOption[]; current: CurrentPeriod }

/** A class as offered in a form. */
export type ClassOption = { id: string; name: string }

export type FeeCategory = { id: number; name: string; description: string; active: boolean }

export type SchoolClass = { id: number; name: string; code: string; level: string; students: number; active: boolean }

export type AcademicSession = { name: string; period: string; status: 'Completed' | 'Current' | 'Upcoming' }
