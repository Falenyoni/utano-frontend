import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { UtanoBrand } from './UtanoBrand'
import { ThemeToggle } from './ThemeToggle'
import { House } from 'lucide-react'

export function AuthShell({ children, wide = false, variant }: { children: ReactNode; wide?: boolean; variant?: 'login' }) {
  return (
    <div className={'auth-shell public-brand' + (variant === 'login' ? ' auth-login' : '')}>
      <header className="auth-header">
        <Link to="/" aria-label="Utano home"><UtanoBrand /></Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link to="/" className="auth-home-link"><House size={17} aria-hidden="true" /><span>Home</span></Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="auth-main">
        <div className={'auth-form-wrap' + (wide ? ' auth-form-wide' : '')}>
          {children}
        </div>
      </main>
      <footer className="auth-footer">Utano &copy; {new Date().getFullYear()}</footer>
    </div>
  )
}
