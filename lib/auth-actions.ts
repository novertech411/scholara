'use server'

import { redirect } from 'next/navigation'
import { getCurrentStaff } from '@/lib/auth'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export async function signIn(email: string, password: string): Promise<{ error: string }> {
  // Demo mode has no database to protect, so any credentials go through.
  if (!isSupabaseConfigured()) redirect('/dashboard')

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (error) return { error: 'That email or password is not correct. Please try again.' }

  // A login alone is not enough: the account must be linked to an active staff record.
  const staff = await getCurrentStaff()
  if (!staff) {
    await supabase.auth.signOut()
    return { error: 'This account is not set up for school staff yet. Please ask your administrator.' }
  }

  redirect('/dashboard')
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient()
    await supabase.auth.signOut()
  }
  redirect('/')
}
