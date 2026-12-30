import { AuthShell } from '@/shared/components/AuthShell'
import { Eye, EyeOff } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useLocation, Link } from 'react-router'
import { useAuth } from '@/shared/lib/auth/AuthContext'
import { login as loginApi, resendVerification } from './authApi'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resendSubmitted, setResendSubmitted] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const needsVerification = error?.toLowerCase().includes('verify your email') ?? false

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setResendSubmitted(false)
    setIsSubmitting(true)
    try {
      const response = await loginApi({ email, password })
      login(response)
      const from = (location.state as { from?: Location })?.from?.pathname ?? '/dashboard'
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResendVerification() {
    await resendVerification(email)
    setResendSubmitted(true)
  }

  return (
    <AuthShell variant="login">
      <form
        onSubmit={handleSubmit}
        className="auth-login-form w-full"
      >
        <div className="auth-login-intro">
          <h1>Welcome back</h1>
          <p>Sign in to your Utano practice workspace.</p>
        </div>

        {error && (
          <div role="alert" className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm rounded-lg px-3 py-2 space-y-2">
            <p>{error}</p>
            {needsVerification && (
              resendSubmitted ? (
                <p className="text-xs">A new verification link is on its way, if that email is registered.</p>
              ) : (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="text-xs font-medium underline hover:no-underline"
                >
                  Resend verification email
                </button>
              )
            )}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block text-sm font-medium mb-2">
            Email
          </label>
          <input
            id="login-email" name="email" autoComplete="username" type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-login-input"
            placeholder="name@practice.com"
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-3 mb-2">
            <label htmlFor="login-password" className="block text-sm font-medium">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs utano-link">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
          <input
            id="login-password" name="password" autoComplete="current-password" type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-login-input auth-login-password"
            required
          />
          <button type="button" className="icon-button absolute right-1 top-1/2 -translate-y-1/2" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="auth-login-submit utano-primary utano-primary-hover"
        >
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="auth-login-register">
          New to Utano?{' '}
          <Link to="/setup" className="utano-link">
            Register a practice
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
