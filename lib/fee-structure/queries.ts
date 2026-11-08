import 'server-only'

import { assignedFeeCategories, classFeeAssignments, feeCategories, getClassFees, schoolClasses } from '@/lib/data/fee-structure'
import type { ClassLevel, FeeStructureData } from '@/lib/fee-structure/types'
import { getDemoPeriods } from '@/lib/periods'
import { createAdminClient } from '@/lib/supabase/admin'

/* eslint-disable @typescript-eslint/no-explicit-any -- this row is JSON built by fee_structure_data in 003_core_screens.sql */

export async function getFeeStructure(schoolId: string): Promise<FeeStructureData> {
  const { data, error } = await createAdminClient().rpc('fee_structure_data', { p_school: schoolId })
  if (error) throw new Error(`fee_structure_data failed: ${error.message}`)
  return {
    categories: data.categories.map((c: any) => ({ id: c.id, name: c.name, description: c.description ?? '', active: c.is_active })),
    classes: data.classes.map((c: any) => ({ id: c.id, name: c.name, code: c.short_code, level: c.level, students: Number(c.students), active: c.is_active })),
    assignments: data.assignments.map((a: any) => ({ classId: a.class_id, categoryId: a.category_id, termId: a.term_id, amount: Number(a.amount) })),
    paymentCounts: data.payment_counts.map((p: any) => ({ classId: p.class_id, termId: p.term_id, count: Number(p.count) })),
  }
}

const demoLevels: Record<string, ClassLevel> = { Primary: 'primary', 'Junior Secondary': 'junior_secondary', 'Senior Secondary': 'senior_secondary' }

export function getDemoFeeStructure(): FeeStructureData {
  const terms = getDemoPeriods().sessions.flatMap(s => s.terms.map(t => ({ id: t.id, session: s.name })))
  return {
    categories: feeCategories.map(c => ({ id: c.name, name: c.name, description: c.description, active: c.active })),
    classes: schoolClasses.map(c => ({ id: c.name, name: c.name, code: c.code, level: demoLevels[c.level] ?? 'primary', students: c.students, active: c.active })),
    assignments: Object.keys(classFeeAssignments).flatMap(className =>
      terms.flatMap(term =>
        getClassFees(className, term.session)
          .filter(fee => assignedFeeCategories.some(c => c.name === fee.category))
          .map(fee => ({ classId: className, categoryId: fee.category, termId: term.id, amount: fee.amount })),
      ),
    ),
    paymentCounts: [],
  }
}
