import type { AcademicSession, FeeCategory, SchoolClass } from '@/lib/types'

export const feeCategories: FeeCategory[] = [
  { id: 0, name: 'Tuition Fee', description: 'Charged every term', active: true },
  { id: 1, name: 'Development Levy', description: 'Annual school development contribution', active: true },
  { id: 2, name: 'Examination Fee', description: 'Assessment and examination charges', active: true },
  { id: 3, name: 'ICT Fee', description: 'Technology and digital learning', active: true },
  { id: 4, name: 'Sports Fee', description: 'Sports and activities', active: true },
  { id: 5, name: 'Laboratory Fee', description: 'Science practicals', active: false },
  { id: 6, name: 'Library Fee', description: 'Library access and resources', active: true },
  { id: 7, name: 'Uniform Fee', description: 'School uniform and supplies', active: false },
]

export const schoolClasses: SchoolClass[] = (
  [
    ['Primary 1', 'P1', 'Primary', 32],
    ['Primary 2', 'P2', 'Primary', 29],
    ['Primary 3', 'P3', 'Primary', 27],
    ['Primary 4', 'P4', 'Primary', 25],
    ['Primary 5', 'P5', 'Primary', 31],
    ['Primary 6', 'P6', 'Primary', 26],
    ['JSS 1', 'JSS1', 'Junior Secondary', 34],
    ['JSS 2', 'JSS2', 'Junior Secondary', 30],
    ['JSS 3', 'JSS3', 'Junior Secondary', 28],
  ] as const
).map(([name, code, level, students], id) => ({ id, name, code, level, students, active: true }))

/** Amounts per class, in the same order as the first five active fee categories. */
export const classFeeAssignments: Record<string, number[]> = {
  'Primary 1': [35000, 15000, 0, 5000, 3000],
  'Primary 2': [35000, 15000, 0, 5000, 3000],
  'Primary 3': [38000, 15000, 0, 5000, 3000],
  'Primary 4': [38000, 15000, 0, 5000, 3000],
  'Primary 5': [42000, 15000, 3000, 5000, 3000],
  'Primary 6': [42000, 15000, 4000, 5000, 3000],
  'JSS 1': [50000, 20000, 0, 10000, 5000],
  'JSS 2': [50000, 20000, 0, 10000, 5000],
  'JSS 3': [52000, 20000, 4000, 10000, 5000],
}

export const assignableClasses = Object.keys(classFeeAssignments)

/** The fee categories that `classFeeAssignments` amounts line up with. */
export const assignedFeeCategories = feeCategories.filter(c => c.active).slice(0, 5)

/** Earlier sessions charged less; fees are this fraction of today's amounts. */
const sessionFeeScale: Record<string, number> = { '2025/2026': 0.9 }

/** Per-term fee items for a class in a given session. Zero-amount items are omitted. */
export const getClassFees = (className: string, session: string) => {
  const amounts = classFeeAssignments[className] ?? []
  const scale = sessionFeeScale[session] ?? 1
  return assignedFeeCategories
    .map((category, i) => ({ category: category.name, amount: Math.round(((amounts[i] ?? 0) * scale) / 500) * 500 }))
    .filter(item => item.amount > 0)
}

export const sessionHistory: AcademicSession[] = [
  { name: '2025/2026', period: '01 Sep 2025 — 31 Jul 2026', status: 'Completed' },
  { name: '2026/2027', period: '01 Sep 2026 — 31 Jul 2027', status: 'Current' },
  { name: '2027/2028', period: '01 Sep 2027 — 31 Jul 2028', status: 'Upcoming' },
]
