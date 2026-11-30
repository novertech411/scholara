'use server'

import { redirect } from 'next/navigation'
import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { getCurrentStaff } from '@/lib/auth'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { createClient } from '@/lib/supabase/server'

export async function signIn(email: string, password: string): Promise<{ error: string }> {
  // Demo mode has no database to protect, so any credentials go through.
  if (!isSupabaseConfigured()) redirect('/dashboard')

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      if (error.code === 'invalid_credentials') {
        return { error: 'That email or password is not correct. Please try again.' }
      }
      if (error.code === 'email_not_confirmed') {
        return { error: 'This account has not been confirmed yet. Please ask your administrator.' }
      }
      if (error.code === 'user_banned') {
        return { error: 'This account has been switched off. Please ask your administrator.' }
      }
      if (error.code === 'over_request_rate_limit') {
        return { error: 'Too many tries. Please wait a few minutes and try again.' }
      }
      if (isAuthRetryableFetchError(error) || error.status === 0 || (error.status !== undefined && error.status >= 500)) {
        return { error: 'We could not reach the school system. Check your internet connection and try again.' }
      }
      return { error: 'Something went wrong while signing in. Please try again in a moment.' }
    }

    // A login alone is not enough: the account must be linked to an active staff record.
    const staff = await getCurrentStaff()
    if (!staff) {
      await supabase.auth.signOut()
      return { error: 'This account is not set up for school staff yet. Please ask your administrator.' }
    }
  } catch (err) {
    console.error('Sign-in failed:', err)
    return { error: 'We could not reach the school system. Check your internet connection and try again.' }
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
