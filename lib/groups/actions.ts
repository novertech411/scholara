'use server'

import { revalidatePath } from 'next/cache'
import { getCurrentStaff, type StaffUser } from '@/lib/auth'
import { isUuid } from '@/lib/groups/queries'
import type { ActionResult } from '@/lib/groups/types'
import { parseAmount } from '@/lib/group-payments'
import { can, type GroupPermission } from '@/lib/permissions'
import { createAdminClient } from '@/lib/supabase/admin'

/*
 * Server Actions are public endpoints: anyone can call them with any arguments. So each one
 * checks the signed-in staff member's role here and treats every argument as untrusted.
 * The school always comes from the staff record, never from the caller.
 */

const GENERIC_ERROR = 'Something went wrong and nothing was saved. Please try again.'
const NOT_ALLOWED = 'Your account is not allowed to do this. Please ask your administrator.'

type Guarded = { staff: StaffUser; error?: never } | { staff?: never; error: string }

async function guard(permission: GroupPermission): Promise<Guarded> {
  const staff = await getCurrentStaff()
  if (!staff) return { error: 'Please sign in again to continue.' }
  if (!can(staff.role, permission)) return { error: NOT_ALLOWED }
  return { staff }
}

async function call<T>(name: string, args: Record<string, unknown>): Promise<ActionResult<T>> {
  const { data, error } = await createAdminClient().rpc(name, args)
  if (!error) return { ok: true, data: data as T }
  // P0001 is RAISE EXCEPTION in the migration: those messages are written for staff.
  if (error.code === 'P0001') return { ok: false, error: error.message }
  console.error(`${name} failed`, error.code, error.message)
  return { ok: false, error: GENERIC_ERROR }
}

function refresh(groupId?: string) {
  revalidatePath('/dashboard/groups')
  revalidatePath('/dashboard/payments')
  if (groupId) revalidatePath(`/dashboard/groups/${groupId}`)
}

function readGroupFields(name: unknown, description: unknown) {
  const cleanName = typeof name === 'string' ? name.trim() : ''
  const cleanDescription = typeof description === 'string' ? description.trim() : ''
  if (!cleanName) return { error: 'Enter a name for this group.' }
  if (cleanName.length > 120) return { error: 'The group name is too long. Use 120 characters or fewer.' }
  if (cleanDescription.length > 500) return { error: 'The description is too long. Use 500 characters or fewer.' }
  return { name: cleanName, description: cleanDescription }
}

export async function createGroup(name: string, description: string): Promise<ActionResult<string>> {
  const { staff, error } = await guard('createGroups')
  if (!staff) return { ok: false, error }
  const fields = readGroupFields(name, description)
  if (fields.error !== undefined) return { ok: false, error: fields.error }

  const result = await call<string>('create_payment_group', { p_school: staff.schoolId, p_name: fields.name, p_description: fields.description, p_staff: staff.id })
  if (result.ok) refresh()
  return result
}

export async function updateGroup(groupId: string, name: string, description: string): Promise<ActionResult> {
  const { staff, error } = await guard('editGroups')
  if (!staff) return { ok: false, error }
  if (!isUuid(groupId)) return { ok: false, error: GENERIC_ERROR }
  const fields = readGroupFields(name, description)
  if (fields.error !== undefined) return { ok: false, error: fields.error }

  const result = await call<undefined>('update_payment_group', { p_school: staff.schoolId, p_group: groupId, p_name: fields.name, p_description: fields.description })
  if (result.ok) refresh(groupId)
  return result
}

export async function deleteGroup(groupId: string): Promise<ActionResult> {
  const { staff, error } = await guard('deleteGroups')
  if (!staff) return { ok: false, error }
  if (!isUuid(groupId)) return { ok: false, error: GENERIC_ERROR }

  const result = await call<undefined>('delete_payment_group', { p_school: staff.schoolId, p_group: groupId })
  if (result.ok) refresh(groupId)
  return result
}

export async function addGroupMember(groupId: string, studentId: string): Promise<ActionResult> {
  const { staff, error } = await guard('manageMembers')
  if (!staff) return { ok: false, error }
  if (!isUuid(groupId) || !isUuid(studentId)) return { ok: false, error: GENERIC_ERROR }

  const result = await call<undefined>('add_payment_group_member', { p_school: staff.schoolId, p_group: groupId, p_student: studentId, p_staff: staff.id })
  if (result.ok) refresh(groupId)
  return result
}

export async function removeGroupMember(groupId: string, studentId: string): Promise<ActionResult> {
  const { staff, error } = await guard('manageMembers')
  if (!staff) return { ok: false, error }
  if (!isUuid(groupId) || !isUuid(studentId)) return { ok: false, error: GENERIC_ERROR }

  const result = await call<undefined>('remove_payment_group_member', { p_school: staff.schoolId, p_group: groupId, p_student: studentId })
  if (result.ok) refresh(groupId)
  return result
}

export type GroupPaymentInput = {
  groupId: string
  /** Generated once per form, so a double tap or retry cannot record the money twice. */
  requestId: string
  total: string
  method: string
  date: string
  transactionReference: string
  notes: string
  allocations: { studentId: string; amount: string }[]
}

export async function recordGroupPayment(input: GroupPaymentInput): Promise<ActionResult<string>> {
  const { staff, error } = await guard('makePayments')
  if (!staff) return { ok: false, error }

  const { groupId, requestId, total, method, date, transactionReference, notes, allocations } = input ?? {}
  if (!isUuid(groupId) || !isUuid(requestId) || !Array.isArray(allocations)) return { ok: false, error: GENERIC_ERROR }
  if (allocations.length > 200) return { ok: false, error: GENERIC_ERROR }

  const parsedTotal = typeof total === 'string' ? parseAmount(total) : null
  if (!parsedTotal) return { ok: false, error: 'Enter the total amount received.' }
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return { ok: false, error: 'Enter the payment date.' }
  if (typeof transactionReference !== 'string' || transactionReference.length > 120) return { ok: false, error: 'The bank reference is too long. Use 120 characters or fewer.' }
  if (typeof notes !== 'string' || notes.length > 500) return { ok: false, error: 'The note is too long. Use 500 characters or fewer.' }

  const rows: { student_id: string; amount: number }[] = []
  for (const allocation of allocations) {
    const amount = typeof allocation?.amount === 'string' ? parseAmount(allocation.amount) : null
    if (amount === null || !isUuid(allocation?.studentId)) return { ok: false, error: 'Each student\'s amount must be a valid amount of money.' }
    rows.push({ student_id: allocation.studentId, amount })
  }

  const result = await call<string>('record_group_payment', {
    p_school: staff.schoolId,
    p_group: groupId,
    p_total: parsedTotal,
    p_method: method,
    p_date: date,
    p_transaction_reference: transactionReference,
    p_notes: notes,
    p_staff: staff.id,
    p_request_id: requestId,
    p_allocations: rows,
  })
  if (result.ok) refresh(groupId)
  return result
}
