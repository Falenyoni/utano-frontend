const MAX_WIDTH_CLASSES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
} as const

interface ModalBackdropProps {
  onClose: () => void
  children: React.ReactNode
  maxWidth?: keyof typeof MAX_WIDTH_CLASSES
  closeOnBackdropClick?: boolean
}

export function ModalBackdrop({
  onClose,
  children,
  maxWidth = 'md',
  closeOnBackdropClick = true,
}: ModalBackdropProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={(e) => {
        if (closeOnBackdropClick && e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={`w-full ${MAX_WIDTH_CLASSES[maxWidth]} bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 shadow-xl p-4 sm:p-6 space-y-4 mx-4 max-h-[90vh] overflow-y-auto`}
      >
        {children}
      </div>
    </div>
  )
}
