import { localDateISO } from '@/shared/lib/dates/localDate'
import { useNavigate } from 'react-router'
import { useState } from 'react'
import { useAppointments } from './useAppointments'
import { useAuth } from '@/shared/lib/auth/AuthContext'
import { RefreshCw, UserPlus } from 'lucide-react'
import { useFeatures } from '@/shared/lib/features/FeaturesContext'
import { WalkInModal } from './WalkInModal'

function todayISO() {
  return localDateISO()
}

const STATUS_BADGE: Record<string, string> = {
  CheckedIn:  'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300',
  InProgress: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
}

const STATUS_LABEL: Record<string, string> = {
  CheckedIn:  'Checked In',
  InProgress: 'With Doctor',
}

export function WaitingRoomPage() {
  const navigate = useNavigate()
  const { hasFeature } = useFeatures()
  const { hasPermission } = useAuth()
  const canOpenVisit = hasFeature('clinical_notes') && hasPermission('clinical_notes.create')
  const canViewVisit = hasFeature('clinical_notes') && (hasPermission('clinical_notes.view') || hasPermission('triage.create'))
  const today = todayISO()
  const [showWalkIn, setShowWalkIn] = useState(false)

  const waitingQuery = useAppointments({ date: today, status: 'CheckedIn', pageSize: 100 }, { refetchInterval: 30000 })
  const progressQuery = useAppointments({ date: today, status: 'InProgress', pageSize: 100 }, { refetchInterval: 30000 })
  const waiting = waitingQuery.data
  const inProgress = progressQuery.data
  const isLoading = waitingQuery.isPending || progressQuery.isPending
  const isError = waitingQuery.isError || progressQuery.isError

  const allPatients = [
    ...(inProgress?.data ?? []).map((a) => ({ ...a, _order: 0 })),
    ...(waiting?.data ?? []).map((a) => ({ ...a, _order: 1 })),
  ].sort((a, b) => {
    if (a._order !== b._order) return a._order - b._order
    return a.startTime.localeCompare(b.startTime)
  })

  const waitingCount = waitingQuery.isError ? undefined : waiting?.totalCount
  const inProgressCount = progressQuery.isError ? undefined : inProgress?.totalCount

  return (
    <div className="space-y-6">
      {showWalkIn && <WalkInModal onClose={() => setShowWalkIn(false)} />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Waiting room</h2>
          <p className="text-sm utano-subtle mt-1">Today's checked-in patients and active appointments</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => { void waitingQuery.refetch(); void progressQuery.refetch() }} className="utano-outline rounded-lg px-4 py-2 text-sm flex items-center gap-2"><RefreshCw size={16}/> Refresh</button>
          {hasPermission('appointments.create') && <button onClick={() => setShowWalkIn(true)} className="utano-primary rounded-lg px-4 py-2 text-sm font-medium flex items-center gap-2"><UserPlus size={17}/> Register walk-in</button>}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="utano-card p-5"><p className="text-sm utano-subtle">Checked in</p><p className="text-3xl font-semibold mt-2">{waitingCount ?? (waitingQuery.isError ? 'Unavailable' : 'Loading')}</p></div>
        <div className="utano-card p-5"><p className="text-sm utano-subtle">In progress</p><p className="text-3xl font-semibold mt-2">{inProgressCount ?? (progressQuery.isError ? 'Unavailable' : 'Loading')}</p></div>
      </div>
      {isError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">Some queue data could not be loaded. Refresh to retry.</p>}
      {isLoading && <p className="text-sm utano-subtle">Loading queue...</p>}
      {!isLoading && !isError && allPatients.length === 0 && <div className="utano-card p-10 text-center"><p className="text-lg font-semibold">Waiting room is empty</p><p className="text-sm utano-subtle mt-2">Patients will appear here once checked in.</p></div>}
      {allPatients.length > 0 && <p className="text-xs utano-subtle">Sorted by scheduled time within each status. Actual check-in times are not available.{(waitingCount ?? 0) + (inProgressCount ?? 0) > allPatients.length && ' Only the first 100 records per status are shown.'}</p>}

      {/* Mobile cards */}
      {allPatients.length > 0 && (
        <div className="sm:hidden space-y-2">
          {allPatients.map((appt, idx) => (
            <div key={appt.id} className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs text-gray-400 font-mono shrink-0">#{idx + 1}</span>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 dark:text-gray-100 truncate">{appt.patientName}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{appt.doctorName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {appt.isOverdue && (
                    <span className="text-xs px-1.5 py-0.5 rounded font-medium bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300">
                      Overdue
                    </span>
                  )}
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_BADGE[appt.status] ?? ''}`}>
                    {STATUS_LABEL[appt.status] ?? appt.status}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400 dark:text-gray-500">{appt.startTime.slice(0, 5)}</span>
                <div>
                  {appt.status === 'CheckedIn' && canOpenVisit && (
                    <button
                      onClick={() => navigate('/consultations/new', { state: { patientId: appt.patientId, patientName: appt.patientName, doctorId: appt.doctorId, doctorName: appt.doctorName, appointmentId: appt.id, visitDate: appt.appointmentDate } })}
                      className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 font-medium"
                    >
                      Open Visit
                    </button>
                  )}
                  {appt.status === 'InProgress' && canViewVisit && appt.visitId && (
                    <button onClick={() => navigate(`/consultations/${appt.visitId}`)}
                      className="text-xs text-yellow-600 dark:text-yellow-400 hover:underline">
                      View Visit
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Desktop table */}
      {allPatients.length > 0 && (
        <div className="utano-table-frame hidden sm:block bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 overflow-x-auto">
          <table aria-label="Waiting room" className="utano-record-table w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">#</th>
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Patient</th>
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Doctor</th>
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Type</th>
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Scheduled time</th>
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Status</th>
                <th scope="col" className="px-4 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {allPatients.map((appt, idx) => (
                <tr key={appt.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                  <td className="px-4 py-3 text-gray-400 dark:text-gray-500 font-mono text-xs">{idx + 1}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900 dark:text-gray-100">{appt.patientName}</p>
                    {appt.notes && <p className="text-xs text-gray-400 dark:text-gray-500 truncate max-w-xs">{appt.notes}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{appt.doctorName}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block text-xs px-2 py-0.5 rounded font-medium ${appt.type === 'WalkIn' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'}`}>
                      {appt.type === 'WalkIn' ? 'Walk-in' : appt.type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-gray-700 dark:text-gray-300">{appt.startTime.slice(0, 5)}</p>

                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {appt.isOverdue && (
                        <span className="text-xs px-1.5 py-0.5 rounded font-medium bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 whitespace-nowrap">
                          Overdue
                        </span>
                      )}
                      <span className={`inline-block text-xs px-2 py-0.5 rounded font-medium ${STATUS_BADGE[appt.status] ?? ''}`}>
                        {STATUS_LABEL[appt.status] ?? appt.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {appt.status === 'CheckedIn' && canOpenVisit && (
                      <button
                        onClick={() => navigate('/consultations/new', {
                          state: {
                            patientId: appt.patientId,
                            patientName: appt.patientName,
                            doctorId: appt.doctorId,
                            doctorName: appt.doctorName,
                            appointmentId: appt.id,
                            visitDate: appt.appointmentDate,
                          }
                        })}
                        className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 font-medium"
                      >
                        Open Visit
                      </button>
                    )}
                    {appt.status === 'InProgress' && canViewVisit && appt.visitId && (
                      <button
                        onClick={() => navigate(`/consultations/${appt.visitId}`)}
                        className="text-xs text-yellow-600 dark:text-yellow-400 hover:underline"
                      >
                        View Visit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
