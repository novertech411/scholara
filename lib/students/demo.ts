import 'server-only'

import { getDemoBursaryTag, getDemoBursaryTypes } from '@/lib/bursaries/queries'
import { termBursaries } from '@/lib/data/bursaries'
import { enrollments } from '@/lib/data/enrollments'
import { feeAdjustments } from '@/lib/data/fee-adjustments'
import { assignableClasses, getClassFees } from '@/lib/data/fee-structure'
import { allPayments } from '@/lib/data/payments'
import { filterStudents, findStudent, students } from '@/lib/data/students'
import { getDemoPeriods } from '@/lib/periods'
import { getPaymentStatus } from '@/lib/student-finance'
import { STUDENT_PAGE_SIZE, type StudentFilters, type StudentPage, type StudentProfileData } from '@/lib/students/types'
import { termNames, type ClassOption, type Student } from '@/lib/types'

export const demoClassOptions: ClassOption[] = assignableClasses.map(name => ({ id: name, name }))

const owing = (s: Student) => Math.max(s.fees - s.paid, 0)

/** Same orders as `studentOrders` in queries.ts. */
const demoOrders: Record<string, (a: Student, b: Student) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  name_desc: (a, b) => b.name.localeCompare(a.name),
  owing_desc: (a, b) => owing(b) - owing(a) || a.name.localeCompare(b.name),
  owing_asc: (a, b) => owing(a) - owing(b) || a.name.localeCompare(b.name),
  class: (a, b) => assignableClasses.indexOf(a.className) - assignableClasses.indexOf(b.className) || a.name.localeCompare(b.name),
}

/** Demo mode has no payment groups, so the group filter never matches. */
export function listDemoStudents(filters: StudentFilters): StudentPage {
  const statusLabel = { fully_paid: 'Fully Paid', partially_paid: 'Partially Paid', unpaid: 'Unpaid' }[filters.status]
  const withBursaries = students.map(s => ({ ...s, bursary: getDemoBursaryTag(s.id), groupName: null }))
  const matches = filterStudents(withBursaries, filters.q)
    .filter(s => !filters.className || s.className === filters.className)
    .filter(s => filters.bursary !== 'with' || (s.bursary && (!filters.bursaryType || s.bursary.typeId === filters.bursaryType)))
    .filter(s => filters.bursary !== 'without' || !s.bursary)
    .filter(() => !filters.group)
    .filter(s => !statusLabel || getPaymentStatus(s.fees, s.paid) === statusLabel)
    .sort(demoOrders[filters.sort] ?? demoOrders.name)
  const from = (filters.page - 1) * STUDENT_PAGE_SIZE
  return {
    rows: matches.slice(from, from + STUDENT_PAGE_SIZE),
    total: matches.length,
    allTotal: students.length,
    page: filters.page,
    pageSize: STUDENT_PAGE_SIZE,
    classes: demoClassOptions,
    bursaryTypes: getDemoBursaryTypes().map(t => ({ value: t.id, label: t.name })),
    groups: [],
  }
}

export function getDemoStudentProfile(id: string): StudentProfileData | null {
  const student = findStudent(id)
  if (!student) return null

  const { sessions, current } = getDemoPeriods()
  const own = enrollments.filter(e => e.studentId === id)
  const [firstName = '', ...rest] = student.name.split(' ')

  return {
    student,
    enrollments: own,
    feeItems: own.flatMap(e => termNames.flatMap(term => getClassFees(e.className, e.session).map(f => ({ session: e.session, term, categoryId: f.category, category: f.category, amount: f.amount })))),
    adjustments: feeAdjustments.filter(a => a.studentId === id),
    termBursaries: termBursaries.filter(b => b.studentId === id),
    bursary: getDemoBursaryTag(id),
    group: null,
    payments: allPayments.filter(p => p.studentId === id),
    sessions,
    current,
    form: {
      firstName,
      lastName: rest.join(' '),
      middleName: '',
      admission: student.admission,
      gender: '',
      dateOfBirth: '',
      dateOfAdmission: '',
      status: 'active',
      classId: student.className,
      admissionType: 'new',
      guardian: {
        id: '',
        fullName: student.guardian?.name ?? '',
        phone: student.guardian?.phone ?? '',
        email: student.guardian?.email ?? '',
        address: student.guardian?.address ?? '',
        relationship: student.guardian?.relationship.toLowerCase() ?? 'guardian',
      },
    },
  }
}
