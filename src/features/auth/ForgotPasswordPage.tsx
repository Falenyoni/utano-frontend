import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { forgotPassword } from './authApi'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)
    try {
      // The backend always returns 200 here regardless of whether the email is registered -
      // that part is deliberate (prevents enumeration). This only shows "check your email" when
      // the request actually succeeded; a genuine network/server failure surfaces as a real error
      // instead of being silently swallowed too.
      await forgotPassword(email)
      setSubmitted(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="h-screen overflow-y-auto flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="bg-white dark:bg-gray-900 p-8 rounded-xl border border-gray-200 dark:border-gray-800 w-full max-w-sm space-y-5 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Reset your password</h1>
          <p className="text-xs text-gray-400 dark:text-gray-500">
            Enter your account email and we'll send you a reset link
          </p>
        </div>

        {submitted ? (
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 text-sm rounded-lg px-3 py-3">
            If that email is registered, a reset link is on its way. Check your inbox (and spam folder) — the link expires in 30 minutes.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm rounded-lg px-3 py-2">
                {error}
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
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] dark:focus:ring-[var(--color-primary)]"
                placeholder="doctor@practice.co.zw"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full utano-primary utano-primary-hover text-white rounded-lg py-2.5 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-gray-400 dark:text-gray-500">
          <Link to="/login" className="text-blue-600 dark:text-blue-400 hover:underline">
            ← Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
