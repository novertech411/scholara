'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { callRpc, GENERIC_ERROR, guard, readDate, readText } from '@/lib/action-helpers'
import { parseAmount } from '@/lib/group-payments'
import { isUuid } from '@/lib/groups/queries'
import type { ActionResult } from '@/lib/groups/types'
import { periodsTag } from '@/lib/periods'
import { classesTag } from '@/lib/students/queries'
import { termNames } from '@/lib/types'

const refresh = () => revalidatePath('/dashboard', 'layout')

/** `tag` names a cached list this change makes out of date. */
async function run<T>(name: string, args: Record<string, unknown>, tag?: string): Promise<ActionResult<T>> {
  const result = await callRpc<T>(name, args)
  if (result.ok) {
    if (tag) updateTag(tag)
    refresh()
  }
  return result
}

export async function saveFeeCategory(input: { id: string; name: string; description: string; active: boolean }): Promise<ActionResult<string>> {
  const { staff, error } = await guard('manageFeeStructure')
  if (!staff) return { ok: false, error }
  if (input?.id && !isUuid(input.id)) return { ok: false, error: GENERIC_ERROR }
  const name = readText(input?.name, 80)
  const description = readText(input?.description, 300)
  if (!name) return { ok: false, error: 'Enter a name for this fee category.' }
  if (description === null) return { ok: false, error: 'The description is too long. Use 300 characters or fewer.' }

  return run('save_fee_category', { p_school: staff.schoolId, p_id: input.id || null, p_name: name, p_description: description, p_active: input.active === true })
}

export async function saveClassFees(input: { classId: string; termId: string; amounts: { categoryId: string; amount: string }[] }): Promise<ActionResult> {
  const { staff, error } = await guard('manageFeeStructure')
  if (!staff) return { ok: false, error }
  if (!isUuid(input?.classId) || !isUuid(input?.termId) || !Array.isArray(input?.amounts) || input.amounts.length > 100) return { ok: false, error: GENERIC_ERROR }

  const rows: { category_id: string; amount: number }[] = []
  for (const item of input.amounts) {
    const amount = typeof item?.amount === 'string' ? (item.amount.trim() === '' ? 0 : parseAmount(item.amount)) : null
    if (amount === null || !isUuid(item?.categoryId)) return { ok: false, error: 'Each fee must be a valid amount of money.' }
    rows.push({ category_id: item.categoryId, amount })
  }

  return run('save_class_fees', { p_school: staff.schoolId, p_class: input.classId, p_term: input.termId, p_amounts: rows })
}

export async function copyClassFees(input: { fromClassId: string; fromTermId: string; toClassId: string; toTermId: string }): Promise<ActionResult<number>> {
  const { staff, error } = await guard('manageFeeStructure')
  if (!staff) return { ok: false, error }
  const { fromClassId, fromTermId, toClassId, toTermId } = input ?? {}
  if (![fromClassId, fromTermId, toClassId, toTermId].every(isUuid)) return { ok: false, error: GENERIC_ERROR }

  return run('copy_class_fees', { p_school: staff.schoolId, p_from_class: fromClassId, p_from_term: fromTermId, p_to_class: toClassId, p_to_term: toTermId })
}

export async function saveClass(input: { id: string; name: string; code: string; level: string; active: boolean }): Promise<ActionResult<string>> {
  const { staff, error } = await guard('manageFeeStructure')
  if (!staff) return { ok: false, error }
  if (input?.id && !isUuid(input.id)) return { ok: false, error: GENERIC_ERROR }
  const name = readText(input?.name, 60)
  const code = readText(input?.code, 20)
  if (!name) return { ok: false, error: 'Enter a name for this class.' }
  if (!code) return { ok: false, error: 'Enter a short code for this class.' }

  return run('save_class', { p_school: staff.schoolId, p_id: input.id || null, p_name: name, p_short_code: code, p_level: input.level, p_active: input.active === true }, classesTag(staff.schoolId))
}

export async function saveAcademicSession(input: { id: string; name: string; startDate: string; endDate: string; terms: { name: string; startDate: string; endDate: string }[] }): Promise<ActionResult<string>> {
  const { staff, error } = await guard('manageFeeStructure')
  if (!staff) return { ok: false, error }
  if (input?.id && !isUuid(input.id)) return { ok: false, error: GENERIC_ERROR }
  const name = readText(input?.name, 20)
  if (!name) return { ok: false, error: 'Write the session name like this: 2027/2028.' }
  if (!readDate(input?.startDate) || !readDate(input?.endDate)) return { ok: false, error: 'Enter the session\'s start and end dates.' }
  if (!Array.isArray(input?.terms)) return { ok: false, error: GENERIC_ERROR }

  const terms = []
  for (const termName of termNames) {
    const term = input.terms.find(t => t?.name === termName)
    if (!readDate(term?.startDate) || !readDate(term?.endDate)) return { ok: false, error: `Enter the start and end dates for ${termName}.` }
    terms.push({ name: termName, start_date: term!.startDate, end_date: term!.endDate })
  }

  return run('save_academic_session', { p_school: staff.schoolId, p_id: input.id || null, p_name: name, p_start: input.startDate, p_end: input.endDate, p_terms: terms }, periodsTag(staff.schoolId))
}

export async function setCurrentPeriod(sessionId: string, termId: string): Promise<ActionResult> {
  const { staff, error } = await guard('manageFeeStructure')
  if (!staff) return { ok: false, error }
  if (!isUuid(sessionId) || !isUuid(termId)) return { ok: false, error: GENERIC_ERROR }

  return run('set_current_period', { p_school: staff.schoolId, p_session: sessionId, p_term: termId }, periodsTag(staff.schoolId))
}
