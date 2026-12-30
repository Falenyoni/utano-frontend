import { useState, useCallback, useEffect } from 'react'
import { useAuth } from '@/shared/lib/auth/AuthContext'
import { Outlet } from 'react-router'
import { Sidebar } from '@/app/layout/Sidebar'
import { Navbar } from '@/app/layout/Navbar'
import { FeaturesProvider } from '@/shared/lib/features/FeaturesContext'
import { TrialBanner, TrialExpiredBanner } from '@/shared/lib/auth/TrialBanner'

function App() {
  const { isAuthenticated } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const closeSidebar = useCallback(() => setSidebarOpen(false), [])

  // Without this, a file dropped anywhere outside a dropzone's exact bounds (e.g. PatientDocuments)
  // falls through to the browser's default behaviour - navigating the whole tab to render the raw
  // file. Blocking it globally means individual dropzones only need to handle their own onDrop.
  useEffect(() => {
    const preventDefault = (e: DragEvent) => e.preventDefault()
    window.addEventListener('dragover', preventDefault)
    window.addEventListener('drop', preventDefault)
    return () => {
      window.removeEventListener('dragover', preventDefault)
      window.removeEventListener('drop', preventDefault)
    }
  }, [])

  if (!isAuthenticated) return <Outlet />

  return (
    <FeaturesProvider>
      <div className="flex h-dvh bg-[var(--utano-bg)]">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:text-slate-900 focus:p-3">Skip to content</a>
        <Sidebar open={sidebarOpen} onClose={closeSidebar} />
        <div className="flex-1 flex flex-col min-w-0">
          <TrialExpiredBanner />
          <TrialBanner />
          <Navbar onMenuClick={() => setSidebarOpen(true)} />
          <main id="main-content" className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
          <footer className="shrink-0 border-t border-gray-200 dark:border-gray-800 px-4 sm:px-6 py-2 text-center text-xs text-gray-400 dark:text-gray-600 bg-white dark:bg-gray-900">
            Utano &copy; {new Date().getFullYear()}
          </footer>
        </div>
      </div>
    </FeaturesProvider>
  )
}

export default App
