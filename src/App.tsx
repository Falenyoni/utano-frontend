import { useState, useCallback, useEffect } from 'react'
import { Outlet } from 'react-router'
import { Sidebar } from '@/app/layout/Sidebar'
import { Navbar } from '@/app/layout/Navbar'
import { FeaturesProvider } from '@/shared/lib/features/FeaturesContext'
import { TrialBanner, TrialExpiredBanner } from '@/shared/lib/auth/TrialBanner'

function App() {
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

  return (
    <FeaturesProvider>
      <div className="flex h-screen bg-gray-50 dark:bg-gray-950">
        <Sidebar open={sidebarOpen} onClose={closeSidebar} />
        <div className="flex-1 flex flex-col min-w-0">
          <TrialExpiredBanner />
          <TrialBanner />
          <Navbar onMenuClick={() => setSidebarOpen(true)} />
          <main className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
            <Outlet />
          </main>
          <footer className="shrink-0 border-t border-gray-200 dark:border-gray-800 px-4 sm:px-6 py-2 text-center text-xs text-gray-400 dark:text-gray-600 bg-white dark:bg-gray-900">
            Utano · By Bongani &copy; {new Date().getFullYear()}
          </footer>
        </div>
      </div>
    </FeaturesProvider>
  )
}

export default App
