import { HeartPulse } from 'lucide-react'
export function UtanoBrand({ compact = false }: { compact?: boolean }) {
  return <div className="flex items-center gap-3 shrink-0">
    <span className="utano-mark" aria-hidden="true"><HeartPulse size={23} strokeWidth={2.2} /></span>
    {!compact && <span className="font-bold text-xl tracking-tight">utano<span className="text-teal-600 dark:text-teal-300">.</span></span>}
  </div>
}
