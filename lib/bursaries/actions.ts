'use server'

import { revalidatePath } from 'next/cache'
import { callRpc, GENERIC_ERROR, guard, readText } from '@/lib/action-helpers'
import type { BursaryTypeInput } from '@/lib/bursaries/types'
import { parseAmount } from '@/lib/group-payments'
import { isUuid } from '@/lib/groups/queries'
import type { ActionResult } from '@/lib/groups/types'

/*
 * Bursary types are Super Admin only. Giving a student a bursary is for anyone who can
 * assign bursaries; a group's bursary is a group setting, so it needs `editGroups`.
 * The database functions check everything again and take the school's payment lock.
 */

const refresh = () => revalidatePath('/dashboard', 'layout')

export async function saveBursaryType(input: BursaryTypeInput): Promise<ActionResult<string>> {
  const { staff, error } = await guard('manageBursaryTypes')
  if (!staff) return { ok: false, error }

  if (input?.id && !isUuid(input.id)) return { ok: false, error: GENERIC_ERROR }
  const name = readText(input?.name, 80)
  if (!name) return { ok: false, error: name === null ? 'The name is too long. Use 80 characters or fewer.' : 'Enter a name for this bursary.' }
  if (input.mode !== 'percentage' && input.mode !== 'fixed') return { ok: false, error: 'Choose a percentage or a fixed amount.' }
  const value = typeof input.value === 'string' ? parseAmount(input.value.replace('%', '')) : null
  if (!value) return { ok: false, error: input.mode === 'percentage' ? 'Enter the percentage off, for example 50.' : 'Enter the amount off, for example 15,000.' }
  if (input.mode === 'percentage' && value > 100) return { ok: false, error: 'A percentage discount cannot be more than 100%.' }
  if (input.appliesTo !== 'all_fees' && input.appliesTo !== 'specific_items') return { ok: false, error: 'Choose which fees this bursary covers.' }
  const itemIds = input.appliesTo === 'specific_items' ? input.itemIds : []
  if (!Array.isArray(itemIds) || itemIds.length > 100 || !itemIds.every(isUuid)) return { ok: false, error: GENERIC_ERROR }
  if (input.appliesTo === 'specific_items' && !itemIds.length) return { ok: false, error: 'Choose at least one fee item for this bursary.' }
  if (typeof input.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(input.color)) return { ok: false, error: 'Choose a colour for the tag.' }

  const result = await callRpc<string>('save_bursary_type', {
    p_school: staff.schoolId,
    p_id: input.id || null,
    p_name: name,
    p_mode: input.mode,
    p_value: value,
    p_applies_to: input.appliesTo,
    p_items: input.appliesTo === 'specific_items' ? itemIds : null,
    p_color: input.color,
    p_staff: staff.id,
  })
  if (result.ok) refresh()
  return result
}

export async function deleteBursaryType(id: string): Promise<ActionResult> {
  const { staff, error } = await guard('manageBursaryTypes')
  if (!staff) return { ok: false, error }
  if (!isUuid(id)) return { ok: false, error: GENERIC_ERROR }

  const result = await callRpc<undefined>('delete_bursary_type', { p_school: staff.schoolId, p_id: id })
  if (result.ok) refresh()
  return result
}

export async function assignStudentBursary(studentId: string, typeId: string): Promise<ActionResult> {
  const { staff, error } = await guard('assignBursaries')
  if (!staff) return { ok: false, error }
  if (!isUuid(studentId)) return { ok: false, error: GENERIC_ERROR }
  if (!isUuid(typeId)) return { ok: false, error: 'Choose a bursary.' }

  const result = await callRpc<undefined>('assign_student_bursary', { p_school: staff.schoolId, p_student: studentId, p_type: typeId, p_staff: staff.id })
  if (result.ok) refresh()
  return result
}

/** `group` means the student went back to their group's bursary. */
export async function removeStudentBursary(studentId: string): Promise<ActionResult<'removed' | 'group'>> {
  const { staff, error } = await guard('assignBursaries')
  if (!staff) return { ok: false, error }
  if (!isUuid(studentId)) return { ok: false, error: GENERIC_ERROR }

  const result = await callRpc<'removed' | 'group'>('remove_student_bursary', { p_school: staff.schoolId, p_student: studentId, p_staff: staff.id })
  if (result.ok) refresh()
  return result
}

export async function setGroupBursary(groupId: string, typeId: string): Promise<ActionResult> {
  const { staff, error } = await guard('editGroups')
  if (!staff) return { ok: false, error }
  if (!isUuid(groupId)) return { ok: false, error: GENERIC_ERROR }
  if (!isUuid(typeId)) return { ok: false, error: 'Choose a bursary.' }

  const result = await callRpc<undefined>('set_group_bursary', { p_school: staff.schoolId, p_group: groupId, p_type: typeId, p_staff: staff.id })
  if (result.ok) refresh()
  return result
}

export async function removeGroupBursary(groupId: string): Promise<ActionResult> {
  const { staff, error } = await guard('editGroups')
  if (!staff) return { ok: false, error }
  if (!isUuid(groupId)) return { ok: false, error: GENERIC_ERROR }

  const result = await callRpc<undefined>('remove_group_bursary', { p_school: staff.schoolId, p_group: groupId })
  if (result.ok) refresh()
  return result
}
