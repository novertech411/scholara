import type { StudentFinanceData } from '@/lib/student-finance'
import type { ClassOption, CurrentPeriod, Student, StudentRecord } from '@/lib/types'

export type GuardianFormValues = {
  /** Set when this is an existing guardian, such as a sibling's parent. */
  id: string
  fullName: string
  phone: string
  email: string
  address: string
  relationship: string
}

export type StudentFormValues = {
  firstName: string
  lastName: string
  middleName: string
  admission: string
  gender: string
  dateOfBirth: string
  dateOfAdmission: string
  status: string
  classId: string
  admissionType: string
  guardian: GuardianFormValues
}

export type GuardianMatch = GuardianFormValues & { children: string[] }

/** Everything the profile page shows. All sessions are included, as the top bar can pick any. */
export type StudentProfileData = StudentFinanceData & {
  student: StudentRecord
  current: CurrentPeriod
  form: StudentFormValues
}

export type StudentFilters = { q: string; className: string; status: string; page: number }

export type StudentPage = {
  rows: Student[]
  total: number
  page: number
  pageSize: number
  /** Class names for the filter, and id + name for the student form. */
  classes: ClassOption[]
}

export const STUDENT_PAGE_SIZE = 50

export const paymentStatusFilters = [
  { value: 'fully_paid', label: 'Fully paid' },
  { value: 'partially_paid', label: 'Partially paid' },
  { value: 'unpaid', label: 'Unpaid' },
]

export const relationshipOptions = [
  { value: 'father', label: 'Father' },
  { value: 'mother', label: 'Mother' },
  { value: 'guardian', label: 'Guardian' },
  { value: 'uncle', label: 'Uncle' },
  { value: 'aunt', label: 'Aunt' },
  { value: 'sibling', label: 'Sibling' },
  { value: 'other', label: 'Other' },
]

export const studentStatusOptions = [
  { value: 'active', label: 'Active' },
  { value: 'graduated', label: 'Graduated' },
  { value: 'withdrawn', label: 'Withdrawn' },
  { value: 'transferred', label: 'Transferred' },
]

export const adjustmentTypeValues: Record<string, string> = { Scholarship: 'scholarship', 'Sibling Discount': 'sibling_discount', Bursary: 'bursary', Other: 'other' }
