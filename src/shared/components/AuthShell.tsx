import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { UtanoBrand } from './UtanoBrand'
import { ThemeToggle } from './ThemeToggle'
import { CheckCircle2, House } from 'lucide-react'

type AuthVariant = 'login' | 'setup'

function AuthStory({ variant }: { variant: AuthVariant }) {
  const isSetup = variant === 'setup'
  return (
    <aside className="auth-story" aria-label={isSetup ? 'Professional trial benefits' : 'About Utano'}>
      <div className="auth-story-image">
        <img
          src={isSetup ? '/utano-team-7d4c6cff.webp' : '/utano-consultation-943c5abb.webp'}
          alt=""
          loading="lazy"
          decoding="async"
          width={1200}
          height={800}
        />
      </div>
      <div className="auth-story-copy">
        {isSetup ? (
          <>
            <h2>Start your Professional trial</h2>
            <p>Everything you need to get your practice up and running.</p>
            <ul className="auth-trial-benefits">
              {['Patient and appointment management', 'Clinical notes and billing', 'Inventory and reporting'].map(benefit => (
                <li key={benefit}><CheckCircle2 size={18} aria-hidden="true" />{benefit}</li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2>Focus on care.</h2>
            <p>Manage your patients, appointments and practice operations in one place.</p>
          </>
        )}
      </div>
    </aside>
  )
}

export function AuthShell({ children, wide = false, variant }: { children: ReactNode; wide?: boolean; variant?: AuthVariant }) {
  const form = (
    <div className={'auth-form-wrap' + (wide ? ' auth-form-wide' : '')}>
      {children}
    </div>
  )
  return (
    <div className={'auth-shell public-brand' + (variant ? ' auth-experience auth-' + variant : '')}>
      <header className="auth-header">
        <Link to="/" aria-label="Utano home"><UtanoBrand /></Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link to="/" className="auth-home-link"><House size={17} aria-hidden="true" /><span>Home</span></Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="auth-main">
        {variant ? (
          <div className="auth-split">
            <AuthStory variant={variant} />
            {form}
          </div>
        ) : form}
      </main>
      <footer className="auth-footer">Utano &copy; {new Date().getFullYear()}</footer>
    </div>
  )
}
