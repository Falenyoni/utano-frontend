import type { ReactNode } from 'react'
import { UtanoBrand } from './UtanoBrand'
import { ThemeToggle } from './ThemeToggle'
import { CalendarDays, Stethoscope, ReceiptText } from 'lucide-react'

export function AuthShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return <div className="auth-shell">
    <aside className="auth-art" aria-hidden="true">
      <img src="/clinic-welcome.webp" alt="" className="auth-art-photo" />
      <div className="auth-art-content">
        <UtanoBrand />
        <div>
          <h2 className="text-4xl lg:text-5xl font-semibold max-w-lg leading-tight mb-5">Connect your practice.<br/>Focus on patient care.</h2>
          <div className="flex flex-wrap gap-x-5 gap-y-3 text-sm text-white/95">
            <span className="flex items-center gap-2"><CalendarDays size={18} /> Scheduling</span>
            <span className="flex items-center gap-2"><Stethoscope size={18} /> Clinical records</span>
            <span className="flex items-center gap-2"><ReceiptText size={18} /> Billing</span>
          </div>
        </div>
      </div>
    </aside>
    <main className="auth-main">
      <header className="flex items-center justify-between gap-3"><UtanoBrand /><ThemeToggle /></header>
      <div className={'auth-form-wrap ' + (wide ? 'max-w-[560px]!' : '')}>{children}</div>
      <footer className="text-xs utano-subtle text-center py-3">Utano &copy; {new Date().getFullYear()}</footer>
    </main>
  </div>
}
