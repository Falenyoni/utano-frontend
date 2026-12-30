import { Moon, Sun, Monitor } from 'lucide-react'
import { useTheme } from '@/shared/lib/theme/ThemeContext'

export function ThemeToggle() {
  const { theme, preference, setPreference } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const Icon = theme === 'dark' ? Sun : Moon
  return (
    <div className="flex items-center gap-1">
      <button type="button" className="icon-button" title={'Switch to ' + next + ' mode'} aria-label={'Switch to ' + next + ' mode'} onClick={() => setPreference(next)}><Icon size={19} /></button>
      {preference !== 'system' && <button type="button" className="icon-button" title="Use system theme" aria-label="Use system theme" onClick={() => setPreference('system')}><Monitor size={16} /></button>}
    </div>
  )
}
