import type { FilterOption } from '@/lib/bursaries/types'
import type { StudentFinanceData } from '@/lib/student-finance'
import type { BursaryTag, ClassOption, CurrentPeriod, Student, StudentRecord } from '@/lib/types'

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
  /** The student's bursary now. The bill uses `termBursaries`, which can differ (see TermBursary). */
  bursary: BursaryTag | null
  group: { id: string; name: string } | null
}

export type StudentFilters = {
  q: string
  className: string
  /** '', 'with' or 'without'. */
  bursary: string
  /** A bursary type id. Only used with bursary = 'with'. */
  bursaryType: string
  /** A payment group id. */
  group: string
  status: string
  sort: string
  page: number
}

export type StudentPage = {
  rows: Student[]
  /** Students matching the filters. */
  total: number
  /** Every student, before filters. Null when no row came back to read it from. */
  allTotal: number | null
  page: number
  pageSize: number
  /** Class names for the filter, and id + name for the student form. */
  classes: ClassOption[]
  bursaryTypes: FilterOption[]
  groups: FilterOption[]
}

export const STUDENT_PAGE_SIZE = 50

export const studentSorts = [
  { value: 'name', label: 'Name (A to Z)' },
  { value: 'name_desc', label: 'Name (Z to A)' },
  { value: 'owing_desc', label: 'Amount owing (highest first)' },
  { value: 'owing_asc', label: 'Amount owing (lowest first)' },
  { value: 'class', label: 'Class' },
]

export const bursaryStatusFilters = [
  { value: 'with', label: 'Bursary students' },
  { value: 'without', label: 'Non-bursary students' },
]

/** Reads the Students page's search params, ignoring anything unexpected. */
export function readStudentFilters(params: Record<string, string | undefined>): StudentFilters {
  const pick = (value: string | undefined, allowed: string[]) => (value && allowed.includes(value) ? value : '')
  const bursary = pick(params.bursary, bursaryStatusFilters.map(f => f.value))
  return {
    q: params.q ?? '',
    className: params.class ?? '',
    bursary,
    bursaryType: bursary === 'with' ? (params.btype ?? '') : '',
    group: params.group ?? '',
    status: pick(params.status, paymentStatusFilters.map(f => f.value)),
    sort: pick(params.sort, studentSorts.map(s => s.value)) || 'name',
    page: Math.max(Number.parseInt(params.page ?? '', 10) || 1, 1),
  }
}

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
