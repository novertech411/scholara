'use client'

import { useState, useTransition } from 'react'
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react'
import { signIn } from '@/lib/auth-actions'

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.')
      return
    }
    setError('')
    startTransition(async () => {
      // On success the action redirects, so a return value always means it failed.
      const result = await signIn(email, password)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <form className="login-form" onSubmit={submit} noValidate>
      <label>
        Email address
        <input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@school.edu.ng" />
      </label>
      <label>
        <span className="login-label-row">
          Password
          <a href="#" className="login-link">Forgot password?</a>
        </span>
        <span className="login-password">
          <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" />
          <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
            {showPassword ? <EyeOff /> : <Eye />}
          </button>
        </span>
      </label>
      {error && <p className="login-error" role="alert">{error}</p>}
      <button type="submit" className="primary-button login-submit" disabled={pending}>
        {pending ? <><Loader2 className="spin" /> Signing in…</> : <>Sign in <ArrowRight /></>}
      </button>
    </form>
  )
}
