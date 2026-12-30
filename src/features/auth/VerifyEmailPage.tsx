import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { verifyEmail, resendVerification } from './authApi'

type Status = 'verifying' | 'success' | 'error'

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''

  const [status, setStatus] = useState<Status>(token ? 'verifying' : 'error')
  const [resendEmail, setResendEmail] = useState('')
  const [resendSubmitted, setResendSubmitted] = useState(false)
  const [isResending, setIsResending] = useState(false)

  useEffect(() => {
    if (!token) return
    verifyEmail(token)
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'))
  }, [token])

  async function handleResend(e: FormEvent) {
    e.preventDefault()
    setIsResending(true)
    try {
      await resendVerification(resendEmail)
      setResendSubmitted(true)
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="h-screen overflow-y-auto flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="bg-white dark:bg-gray-900 p-8 rounded-xl border border-gray-200 dark:border-gray-800 w-full max-w-sm space-y-5 shadow-sm">
        {status === 'verifying' && (
          <div className="space-y-1 text-center">
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Verifying your email…</h1>
          </div>
        )}

        {status === 'success' && (
          <>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Email verified</h1>
              <p className="text-xs text-gray-400 dark:text-gray-500">Your 30-day trial is now active.</p>
            </div>
            <Link
              to="/login"
              className="block w-full text-center utano-primary utano-primary-hover text-white rounded-lg py-2.5 text-sm font-medium transition-colors"
            >
              Go to Sign In
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Link invalid or expired</h1>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                Enter your email and we'll send you a new verification link.
              </p>
            </div>

            {resendSubmitted ? (
              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 text-sm rounded-lg px-3 py-3">
                If that email is registered and not yet verified, a new link is on its way.
              </div>
            ) : (
              <form onSubmit={handleResend} className="space-y-3">
                <input
                  type="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] dark:focus:ring-[var(--color-primary)]"
                  placeholder="admin@practice.co.zw"
                  required
                />
                <button
                  type="submit"
                  disabled={isResending}
                  className="w-full utano-primary utano-primary-hover text-white rounded-lg py-2.5 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isResending ? 'Sending…' : 'Resend verification link'}
                </button>
              </form>
            )}
          </>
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
