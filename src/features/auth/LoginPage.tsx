import { useState, type FormEvent } from 'react'
import { useNavigate, useLocation, Link } from 'react-router'
import { useAuth } from '@/shared/lib/auth/AuthContext'
import { login as loginApi, resendVerification } from './authApi'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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
      const from = (location.state as { from?: Location })?.from?.pathname ?? '/'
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
    <div className="h-screen overflow-y-auto flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-gray-900 p-8 rounded-xl border border-gray-200 dark:border-gray-800 w-full max-w-sm space-y-5 shadow-sm"
      >
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Sign in to Utano</h1>
          <p className="text-xs text-gray-400 dark:text-gray-500">Practice management platform</p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm rounded-lg px-3 py-2 space-y-2">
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
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            placeholder="doctor@practice.co.zw"
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="text-center text-xs text-gray-400 dark:text-gray-500">
          New clinic?{' '}
          <Link to="/setup" className="text-blue-600 dark:text-blue-400 hover:underline">
            Register a practice
          </Link>
        </p>
      </form>
    </div>
  )
}
