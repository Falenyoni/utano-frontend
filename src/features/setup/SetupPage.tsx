import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AuthShell } from '@/shared/components/AuthShell'
import { CheckCircle2 } from 'lucide-react'
import { createPractice } from './setupApi'
import { inputClass, labelClass } from '@/shared/constants/formStyles'

interface Field {
  label: string
  key: string
  type?: string
  placeholder?: string
}

const PRACTICE_FIELDS: Field[] = [
  { label: 'Practice Name', key: 'name', placeholder: 'e.g. Westgate Clinic' },
  { label: 'Contact Email', key: 'contactEmail', type: 'email', placeholder: 'admin@clinic.co.zw' },
  { label: 'Contact Phone', key: 'contactPhone', placeholder: '+263 77 123 4567' },
  { label: 'Physical Address', key: 'physicalAddress', placeholder: '14 Westgate Drive, Harare' },
]

const ADMIN_FIELDS: Field[] = [
  { label: 'First Name', key: 'adminFirstName' },
  { label: 'Last Name', key: 'adminLastName' },
  { label: 'Email', key: 'adminEmail', type: 'email' },
  { label: 'Password', key: 'adminPassword', type: 'password' },
]

type FormState = {
  name: string
  contactEmail: string
  contactPhone: string
  physicalAddress: string
  adminFirstName: string
  adminLastName: string
  adminEmail: string
  adminPassword: string
}

const EMPTY: FormState = {
  name: '', contactEmail: '', contactPhone: '', physicalAddress: '',
  adminFirstName: '', adminLastName: '', adminEmail: '', adminPassword: '',
}


export function SetupPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<{ practiceId: string; practiceName: string } | null>(null)

  function set(key: keyof FormState, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (step === 1) { setStep(2); return }
    setIsSubmitting(true)
    try {
      const result = await createPractice(form)
      setSuccess({ practiceId: result.practiceId, practiceName: result.practiceName })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (success) {
    return (
      <AuthShell>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm p-8 w-full max-w-md space-y-4">
          <CheckCircle2 className="mx-auto text-green-600" size={42} />
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 text-center">Check your email</h1>
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-sm space-y-3">
            <div>
              <span className="text-gray-500 dark:text-gray-400 text-xs font-medium uppercase tracking-wide">Practice</span>
              <p className="font-medium text-gray-900 dark:text-gray-100 mt-0.5">{success.practiceName}</p>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400 text-xs font-medium uppercase tracking-wide">Practice ID</span>
              <p className="font-mono text-xs text-gray-700 dark:text-gray-300 break-all mt-0.5">{success.practiceId}</p>
            </div>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
            We've sent a verification link to your email. Click it to activate your 30-day trial and sign in.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="w-full utano-primary utano-primary-hover text-white rounded-lg py-2.5 text-sm font-medium transition-colors"
          >
            Go to Sign In
          </button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell wide>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <p className="text-sm utano-subtle font-medium">Step {step} of 2</p>
          <div className="flex gap-2" aria-hidden="true"><div className="h-1.5 flex-1 rounded-full utano-primary"/><div className={'h-1.5 flex-1 rounded-full '+(step === 2 ? 'utano-primary' : 'bg-gray-200 dark:bg-gray-700')}/></div>
          <h1 className="text-3xl font-semibold tracking-tight">{step === 1 ? 'Set up your practice' : 'Create your admin account'}</h1>
          <p className="text-sm utano-subtle">30 days of full Professional access, no card required.</p>
        </div>
        {error && <div role="alert" className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm rounded-lg px-3 py-2">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(step === 1 ? PRACTICE_FIELDS : ADMIN_FIELDS).map(({label,key,type,placeholder}) => (
            <div key={key} className={key === 'physicalAddress' || key === 'adminPassword' || key === 'adminEmail' ? 'sm:col-span-2' : ''}>
              <label htmlFor={key} className={labelClass}>{label}</label>
              <input id={key} name={key} type={type ?? (key === 'contactPhone' ? 'tel' : 'text')} value={form[key as keyof FormState]} onChange={e => set(key as keyof FormState,e.target.value)}
                placeholder={placeholder} className={inputClass} required autoComplete={key === 'adminPassword' ? 'new-password' : type === 'email' ? 'email' : key === 'name' ? 'organization' : key === 'contactPhone' ? 'tel' : key === 'physicalAddress' ? 'street-address' : key === 'adminFirstName' ? 'given-name' : 'family-name'}/>
            </div>
          ))}
        </div>
        <div className="flex gap-3">
          {step === 2 && <button type="button" onClick={() => { setStep(1); setError(null) }} disabled={isSubmitting} className="utano-outline rounded-lg px-5 py-3 text-sm font-medium">Back</button>}
          <button type="submit" disabled={isSubmitting} className="flex-1 utano-primary rounded-lg py-3 text-sm font-medium">{isSubmitting ? 'Creating practice...' : step === 1 ? 'Continue' : 'Create practice'}</button>
        </div>
        <p className="text-sm utano-subtle text-center">Already have an account? <Link to="/login" className="utano-link">Sign in</Link></p>
      </form>
    </AuthShell>
  )
}
