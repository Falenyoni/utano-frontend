import { useState } from 'react'
import { Link, Outlet } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { usePatients } from './usePatients'
import { PatientImportModal } from './PatientImportModal'
import { useAuth } from '@/shared/lib/auth/AuthContext'

export function PatientsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [page, setPage] = useState(1)
  const [showImport, setShowImport] = useState(false)
  const qc = useQueryClient()
  const { hasPermission } = useAuth()

  const { data, isLoading, error } = usePatients({ searchTerm, page, pageSize: 20 })

  return (
    <div className="space-y-6">
      {/* Renders NewPatientModal (patients/new) or PatientDetailModal (patients/:id) on top */}
      <Outlet />

      {showImport && (
        <PatientImportModal
          onClose={() => setShowImport(false)}
          onDone={() => { qc.invalidateQueries({ queryKey: ['patients'] }); setShowImport(false) }}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Patients</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {data ? `${data.totalCount} total` : 'Loading patient records...'}
          </p>
        </div>
        {hasPermission('patients.create') && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowImport(true)}
              className="px-4 py-2 text-sm font-medium rounded-md border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              ↑ Import
            </button>
            <Link
              to="/patients/new"
              className="inline-block utano-primary text-white rounded-md px-4 py-2 text-sm font-medium utano-primary-hover"
            >
              + Register
            </Link>
          </div>
        )}
      </div>

      <input
        type="text"
        value={searchTerm}
        onChange={(e) => { setSearchTerm(e.target.value); setPage(1) }}
        placeholder="Search by name or national ID..."
        aria-label="Search patients"
        className="utano-field w-full max-w-sm rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm placeholder:text-gray-400 dark:placeholder:text-gray-500"
      />

      {isLoading && <div className="text-sm text-gray-500 dark:text-gray-400">Loading...</div>}
      {error && <div className="text-sm text-red-600 dark:text-red-400">Failed to load patients. Please try again.</div>}

      {data && data.data.length === 0 && (
        <div className="text-sm text-gray-400 dark:text-gray-500">No patients found.</div>
      )}

      {data && data.data.length > 0 && (
        <>
          {/* Mobile cards */}
          <div className="sm:hidden space-y-2">
            {data.data.map((patient) => (
              <Link
                key={patient.id}
                to={`/patients/${patient.id}`}
                className="flex items-center justify-between bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">{patient.fullName}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {patient.identifierType === 'Pending' ? 'Pending' : patient.identifierValue}
                  </p>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">{patient.status}</span>
              </Link>
            ))}
          </div>

          {/* Desktop table */}
          <div className="utano-table-frame hidden sm:block bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 overflow-x-auto">
            <table aria-label="Patient records" className="utano-record-table w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Name</th>
                  <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Identifier</th>
                  <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Status</th>
                  <th scope="col" className="text-right px-4 py-2 font-medium text-gray-500 dark:text-gray-400"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((patient) => (
                  <tr key={patient.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                    <td className="px-4 py-2 font-semibold text-gray-900 dark:text-gray-100">{patient.fullName}</td>
                    <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                      {patient.identifierType === 'Pending' ? 'Pending' : patient.identifierValue}
                    </td>
                    <td className="px-4 py-2 text-gray-600 dark:text-gray-400">{patient.status}</td>
                    <td className="px-4 py-2 text-right">
                      <Link
                        to={`/patients/${patient.id}`}
                        className="utano-row-action inline-block text-sm font-medium rounded-md px-3 py-1"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={!data.hasPreviousPage}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            Page {data.page} of {data.totalPages}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={!data.hasNextPage}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}
