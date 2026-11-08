import 'server-only'

import { getCurrentStaff, type StaffUser } from '@/lib/auth'
import type { ActionResult } from '@/lib/groups/types'
import { can, type Permission } from '@/lib/permissions'
import { createAdminClient } from '@/lib/supabase/admin'
import { isSupabaseConfigured } from '@/lib/supabase/config'

/*
 * Shared by Server Actions. They are public endpoints, so each one calls `guard` first and
 * treats every argument as untrusted. The school always comes from the staff record.
 */

export const GENERIC_ERROR = 'Something went wrong and nothing was saved. Please try again.'
export const NOT_ALLOWED = 'Your account is not allowed to do this. Please ask your administrator.'
export const DEMO_ERROR = 'This is demo mode, so changes are not saved. Connect Supabase to save them.'

type Guarded = { staff: StaffUser; error?: never } | { staff?: never; error: string }

export async function guard(permission: Permission): Promise<Guarded> {
  if (!isSupabaseConfigured()) return { error: DEMO_ERROR }
  const staff = await getCurrentStaff()
  if (!staff) return { error: 'Please sign in again to continue.' }
  if (!can(staff.role, permission)) return { error: NOT_ALLOWED }
  return { staff }
}

export async function callRpc<T>(name: string, args: Record<string, unknown>): Promise<ActionResult<T>> {
  const { data, error } = await createAdminClient().rpc(name, args)
  if (!error) return { ok: true, data: data as T }
  // P0001 is RAISE EXCEPTION in the migrations: those messages are written for staff.
  if (error.code === 'P0001') return { ok: false, error: error.message }
  console.error(`${name} failed`, error.code, error.message)
  return { ok: false, error: GENERIC_ERROR }
}

/** Reads a date from a form. Empty and malformed values both give null. */
export function readDate(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  return Number.isNaN(Date.parse(value)) ? null : value
}

/** A trimmed string, or null when it is not a string or is longer than `max`. */
export function readText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const text = value.trim()
  return text.length > max ? null : text
}

/** Today at the school, not on the server. */
export const schoolToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date())
