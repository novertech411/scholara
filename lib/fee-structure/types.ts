export type FeeCategoryRow = { id: string; name: string; description: string; active: boolean }

export type ClassLevel = 'primary' | 'junior_secondary' | 'senior_secondary'

export type ClassRow = { id: string; name: string; code: string; level: ClassLevel; students: number; active: boolean }

export type FeeAssignmentRow = { classId: string; categoryId: string; termId: string; amount: number }

export type FeeStructureData = {
  categories: FeeCategoryRow[]
  classes: ClassRow[]
  assignments: FeeAssignmentRow[]
  /** Payments already recorded per class and term, to warn before fees change. */
  paymentCounts: { classId: string; termId: string; count: number }[]
}

export const levelLabels: Record<ClassLevel, string> = { primary: 'Primary', junior_secondary: 'Junior Secondary', senior_secondary: 'Senior Secondary' }
