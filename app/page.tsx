import { LoginForm } from '@/components/auth/login-form'
import { Brand } from '@/components/layout/brand'
import { school } from '@/lib/data/school'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import '@/components/auth/login.css'

export default function LoginPage() {
  return (
    <main className="login-page">
      <section className="login-card">
        <Brand />
        <h1>Welcome back</h1>
        <p>Sign in to manage fees and payments for {school.fullName}.</p>
        <LoginForm />
        {!isSupabaseConfigured() && <p className="login-footer">Demo mode — any email and password will sign you in.</p>}
      </section>
    </main>
  )
}
