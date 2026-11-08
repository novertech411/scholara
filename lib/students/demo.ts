import 'server-only'

import { enrollments } from '@/lib/data/enrollments'
import { feeAdjustments } from '@/lib/data/fee-adjustments'
import { assignableClasses, getClassFees } from '@/lib/data/fee-structure'
import { allPayments } from '@/lib/data/payments'
import { filterStudents, findStudent, students } from '@/lib/data/students'
import { getDemoPeriods } from '@/lib/periods'
import { getPaymentStatus } from '@/lib/student-finance'
import { STUDENT_PAGE_SIZE, type StudentFilters, type StudentPage, type StudentProfileData } from '@/lib/students/types'
import { termNames, type ClassOption } from '@/lib/types'

export const demoClassOptions: ClassOption[] = assignableClasses.map(name => ({ id: name, name }))

export function listDemoStudents(filters: StudentFilters): StudentPage {
  const statusLabel = { fully_paid: 'Fully Paid', partially_paid: 'Partially Paid', unpaid: 'Unpaid' }[filters.status]
  const matches = filterStudents(students, filters.q)
    .filter(s => !filters.className || s.className === filters.className)
    .filter(s => !statusLabel || getPaymentStatus(s.fees, s.paid) === statusLabel)
  const from = (filters.page - 1) * STUDENT_PAGE_SIZE
  return { rows: matches.slice(from, from + STUDENT_PAGE_SIZE), total: matches.length, page: filters.page, pageSize: STUDENT_PAGE_SIZE, classes: demoClassOptions }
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
