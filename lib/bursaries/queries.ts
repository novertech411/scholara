import 'server-only'

import { bursaryTypes, studentBursaries } from '@/lib/data/bursaries'
import { feeCategories } from '@/lib/data/fee-structure'
import type { BursaryType, FeeItemOption } from '@/lib/bursaries/types'
import { createAdminClient } from '@/lib/supabase/admin'
import type { BursaryTag } from '@/lib/types'

/* eslint-disable @typescript-eslint/no-explicit-any -- these rows are JSON built by the functions in 004_bursaries.sql */

export async function listBursaryTypes(schoolId: string): Promise<BursaryType[]> {
  const { data, error } = await createAdminClient().rpc('list_bursary_types', { p_school: schoolId })
  if (error) throw new Error(`list_bursary_types failed: ${error.message}`)
  return (data as any[]).map(t => ({
    id: t.id,
    name: t.name,
    mode: t.discount_mode,
    value: Number(t.discount_value),
    appliesTo: t.applies_to,
    itemIds: t.applicable_fee_items,
    itemNames: t.item_names,
    color: t.color,
    studentCount: Number(t.student_count),
    groupCount: Number(t.group_count),
  }))
}

/** Fee categories for the bursary form, active ones first. */
export async function listFeeItemOptions(schoolId: string): Promise<FeeItemOption[]> {
  const { data, error } = await createAdminClient()
    .from('fee_categories')
    .select('id, name, is_active')
    .eq('school_id', schoolId)
    .order('is_active', { ascending: false })
    .order('name')
  if (error) throw new Error(`fee_categories failed: ${error.message}`)
  return data.map(c => ({ id: c.id, name: c.name, active: c.is_active }))
}

/** A `bursary` object from student_profile or payment_group_detail. */
export const toBursaryTag = (row: any): BursaryTag | null =>
  row ? { typeId: row.type_id, name: row.name, mode: row.discount_mode, value: Number(row.discount_value), color: row.color, source: row.source } : null

export function getDemoBursaryTypes(): BursaryType[] {
  return bursaryTypes.map(t => ({
    ...t,
    itemNames: t.itemIds,
    studentCount: studentBursaries.filter(s => s.typeId === t.id).length,
    groupCount: 0,
  }))
}

export const getDemoFeeItemOptions = (): FeeItemOption[] => feeCategories.map(c => ({ id: c.name, name: c.name, active: c.active }))

export function getDemoBursaryTag(studentId: string): BursaryTag | null {
  const held = studentBursaries.find(s => s.studentId === studentId)
  const type = held && bursaryTypes.find(t => t.id === held.typeId)
  return held && type ? { typeId: type.id, name: type.name, mode: type.mode, value: type.value, color: type.color, source: held.source } : null
}
