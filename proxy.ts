import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isSupabaseConfigured } from '@/lib/supabase/config'

/** Keeps the Supabase session fresh and sends signed-out visitors back to the login page. */
export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.next()

  let response = NextResponse.next({ request })
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  // Runs on every navigation and prefetch, so it avoids a trip to Supabase when it can.
  // Pages still check the staff record through getCurrentStaff.
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) return NextResponse.redirect(new URL('/', request.url))
  return response
}

export const config = { matcher: ['/dashboard/:path*'] }
