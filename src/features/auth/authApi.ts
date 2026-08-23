import { apiFetch } from '@/shared/lib/api/apiFetch'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  userId: string
  fullName: string
  email: string
  role: string
  roles: string[]
  permissions: string[]
  practiceId: string
  practiceName: string
  primaryColor: string | null
  logoUrl: string | null
  hasDispensary: boolean
  subscriptionTier: string
  subscriptionStatus: string
  trialEndsAt: string | null
  accessToken: string
  refreshToken: string
  expiresAt: string
}

export async function login(request: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => null)
    throw new Error(err?.message ?? err?.detail ?? 'Invalid email or password')
  }

  return response.json()
}
export interface RefreshRequest {
  userId: string
  token: string
}

export interface RefreshResponse {
  accessToken: string
  refreshToken: string
  expiresAt: string
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiFetch('/api/auth/password', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword }),
  })
}

export async function refresh(request: RefreshRequest): Promise<RefreshResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error('Session expired')
  }

  return response.json()
}

export async function forgotPassword(email: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })

  if (!response.ok) {
    throw new Error('Something went wrong. Please try again.')
  }
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, newPassword }),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => null)
    throw new Error(err?.message ?? err?.detail ?? 'This reset link is invalid or has expired.')
  }
}

export async function verifyEmail(token: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => null)
    throw new Error(err?.message ?? err?.detail ?? 'This verification link is invalid or has expired.')
  }
}

export async function resendVerification(email: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/resend-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })

  if (!response.ok) {
    throw new Error('Something went wrong. Please try again.')
  }
}
