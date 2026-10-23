'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.')
      return
    }
    // Demo mode: no backend yet, so any credentials sign in.
    router.push('/dashboard')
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
      <button type="submit" className="primary-button login-submit">
        Sign in <ArrowRight />
      </button>
    </form>
  )
}
