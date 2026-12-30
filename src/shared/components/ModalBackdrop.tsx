import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

const widths = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl', '2xl': 'max-w-2xl' } as const
interface ModalBackdropProps {
  onClose: () => void
  children: ReactNode
  maxWidth?: keyof typeof widths
  closeOnBackdropClick?: boolean
}
export function ModalBackdrop({ onClose, children, maxWidth = 'md', closeOnBackdropClick = true }: ModalBackdropProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    return () => { if (dialog.open) dialog.close(); if (previous?.isConnected) previous.focus() }
  }, [])
  return createPortal(
    <dialog ref={ref} aria-label="Utano dialog" onCancel={e => { e.preventDefault(); if (closeOnBackdropClick) onClose() }}
      onClick={e => { if (closeOnBackdropClick && e.target === e.currentTarget) onClose() }}
      className={'utano-capture-dialog fixed inset-0 m-auto w-[calc(100%-2rem)] ' + widths[maxWidth] + ' max-h-[90dvh] rounded-xl border border-[var(--utano-border)] bg-[var(--utano-surface)] text-[var(--utano-text)] p-0 shadow-xl backdrop:bg-black/50'}>
      <div className="utano-dialog-body relative p-4 sm:p-6 space-y-4">
        <button type="button" onClick={onClose} aria-label="Close dialog" className="icon-button absolute top-2 right-2"><X size={20} /></button>
        {children}
      </div>
    </dialog>, document.body
  )
}
