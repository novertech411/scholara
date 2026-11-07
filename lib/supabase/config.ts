/**
 * True once real Supabase values are set. Until then the app stays in demo mode:
 * any login works and the mock screens run, but group features show a setup notice.
 */
export function isSupabaseConfigured() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !anonKey || !serviceKey) return false
  if (/your|placeholder/i.test(`${url}${anonKey}${serviceKey}`)) return false
  try {
    return new URL(url).protocol.startsWith('http')
  } catch {
    return false
  }
}
