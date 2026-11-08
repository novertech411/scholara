import 'server-only'

import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'
import type { StaffRole } from '@/lib/supabase/database.types'

export type StaffUser = {
  id: string
  schoolId: string
  name: string
  initials: string
  role: StaffRole
}

/**
 * The signed-in staff member, or null. A Supabase account only counts once an admin has
 * linked it to an active `staff` row, so an account alone never grants access. The row is read
 * on every request, so deactivating someone or changing their role applies straight away.
 */
export const getCurrentStaff = cache(async (): Promise<StaffUser | null> => {
  if (!isSupabaseConfigured()) return null

  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  const userId = auth?.claims?.sub
  if (!userId) return null

  const { data } = await createAdminClient()
    .from('staff')
    .select('id, school_id, first_name, last_name, role')
    .eq('auth_user_id', userId)
    .eq('is_active', true)
    .maybeSingle()
  if (!data) return null

  return {
    id: data.id,
    schoolId: data.school_id,
    name: `${data.first_name} ${data.last_name}`,
    initials: `${data.first_name[0] ?? ''}${data.last_name[0] ?? ''}`.toUpperCase(),
    role: data.role,
  }
})

/**
 * For pages that need the database. Returns null in demo mode, so the page can show the
 * setup notice, and sends anyone not signed in as staff back to the login page.
 */
export async function requireStaffOrDemo(): Promise<StaffUser | null> {
  if (!isSupabaseConfigured()) return null
  const staff = await getCurrentStaff()
  if (!staff) redirect('/')
  return staff
}
