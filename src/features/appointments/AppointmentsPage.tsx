import { localDateISO } from '@/shared/lib/dates/localDate'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useAppointments, useCancelAppointment, useCheckInAppointment, useUndoNoShowAppointment, useRescheduleAppointment, useReassignAppointment, useDoctors } from './useAppointments'
import { ImportAppointmentsModal } from './ImportAppointmentsModal'
import { DayGridView } from './DayGridView'
import { type AppointmentSummary } from './appointmentsApi'
import { useFeatures } from '@/shared/lib/features/FeaturesContext'
import { inputClass } from '@/shared/constants/formStyles'
import { WalkInModal } from './WalkInModal'
import { NewAppointmentModal } from './NewAppointmentModal'

const STATUS_COLORS: Record<string, string> = {
  Scheduled:  'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  Confirmed:  'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  CheckedIn:  'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300',
  InProgress: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  Completed:  'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  Cancelled:  'bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400',
  NoShow:     'bg-orange-100 text-orange-600 dark:bg-orange-900 dark:text-orange-400',
}

const ACTIVE_STATUSES = ['Scheduled', 'Confirmed', 'CheckedIn', 'InProgress']
const ALL_STATUSES = ['Scheduled', 'Confirmed', 'CheckedIn', 'InProgress', 'Completed', 'Cancelled', 'NoShow']
type ViewMode = 'list' | 'grid'

function todayISO() {
  return localDateISO()
}

function nowHHMM() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

export function AppointmentsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const onlyOverdue = searchParams.get('overdue') === '1'
  const [date, setDate] = useState(todayISO())
  const [status, setStatus] = useState(searchParams.get('status') ?? '')
  const [page, setPage] = useState(1)
  const [view, setView] = useState<ViewMode>('list')

  function clearOverdueFilter() {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete('overdue')
      return next
    })
    setPage(1)
  }

  const [showImport, setShowImport] = useState(false)
  const [showWalkIn, setShowWalkIn] = useState(false)
  const [newAppointmentState, setNewAppointmentState] = useState<{
    doctorId?: string; doctorName?: string
    date?: string; startTime?: string; endTime?: string
  } | null>(null)
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [cancelReason, setCancelReason] = useState('')

  const [rescheduleId, setRescheduleId] = useState<string | null>(null)
  const [newDate, setNewDate] = useState('')
  const [newStartTime, setNewStartTime] = useState('')
  const [newEndTime, setNewEndTime] = useState('')

  const [reassignId, setReassignId] = useState<string | null>(null)
  const [reassignDoctorId, setReassignDoctorId] = useState('')

  const { hasFeature } = useFeatures()
  const canOpenVisit = hasFeature('clinical_notes')

  const today = todayISO()
  const nowTime = nowHHMM()

  // For grid view, fetch all appointments without pagination
  const listParams = onlyOverdue
    ? { onlyOverdue: true, status: status || undefined, page, pageSize: 20 }
    : { date, status: status || undefined, page, pageSize: 20 }
  const gridParams = { date, status: status || undefined, page: 1, pageSize: 200 }
  const effectiveView: ViewMode = onlyOverdue ? 'list' : view
  const { data, isLoading, error } = useAppointments(effectiveView === 'grid' ? gridParams : listParams)
  const { data: doctorsData } = useDoctors()

  const cancelMutation = useCancelAppointment()
  const checkInMutation = useCheckInAppointment()
  const undoNoShowMutation = useUndoNoShowAppointment()
  const rescheduleMutation = useRescheduleAppointment()
  const reassignMutation = useReassignAppointment()

  function openReschedule(appt: AppointmentSummary) {
    setRescheduleId(appt.id)
    setNewDate(appt.appointmentDate)
    setNewStartTime(appt.startTime.slice(0, 5))
    setNewEndTime(appt.endTime.slice(0, 5))
  }

  function handleCancel() {
    if (!cancelId || !cancelReason.trim()) return
    cancelMutation.mutate(
      { id: cancelId, reason: cancelReason },
      { onSuccess: () => { setCancelId(null); setCancelReason('') } },
    )
  }

  function handleReschedule() {
    if (!rescheduleId || !newDate || !newStartTime || !newEndTime) return
    rescheduleMutation.mutate(
      { id: rescheduleId, newDate, newStartTime, newEndTime },
      { onSuccess: () => { setRescheduleId(null) } },
    )
  }

  function handleReassign() {
    if (!reassignId || !reassignDoctorId) return
    const doctor = doctorsData?.find((d) => d.id === reassignDoctorId)
    if (!doctor) return
    reassignMutation.mutate(
      { id: reassignId, newDoctorId: doctor.id, newDoctorName: doctor.fullName },
      { onSuccess: () => { setReassignId(null); setReassignDoctorId('') } },
    )
  }

  const appointments = data?.data ?? []

  return (
    <div className="space-y-6">
      {showImport && <ImportAppointmentsModal onClose={() => setShowImport(false)} />}
      {showWalkIn && <WalkInModal onClose={() => setShowWalkIn(false)} />}
      {newAppointmentState !== null && (
        <NewAppointmentModal prefill={newAppointmentState} onClose={() => setNewAppointmentState(null)} />
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Appointments</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {data ? `${data.totalCount} appointment${data.totalCount !== 1 ? 's' : ''}` : 'Loading...'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setShowImport(true)}
            className="border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800">
            ↑ Import CSV
          </button>
          <button onClick={() => setShowWalkIn(true)}
            className="inline-block border border-blue-600 text-blue-600 dark:text-blue-400 rounded-md px-4 py-2 text-sm font-medium hover:bg-blue-50 dark:hover:bg-blue-950">
            + Walk-in
          </button>
          <button onClick={() => setNewAppointmentState({})}
            className="inline-block utano-primary text-white rounded-md px-4 py-2 text-sm font-medium utano-primary-hover">
            + Book Appointment
          </button>
        </div>
      </div>

      {/* Controls */}
      {onlyOverdue ? (
        <div className="flex items-center gap-3 flex-wrap bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-900 rounded-md px-4 py-2.5">
          <span className="text-sm text-orange-800 dark:text-orange-300">
            Showing overdue appointments across all dates
          </span>
          <button
            onClick={clearOverdueFilter}
            className="text-sm text-orange-700 dark:text-orange-400 underline hover:no-underline ml-auto"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-3 flex-wrap">
          <input
            type="date"
            value={date}
            onChange={(e) => { setDate(e.target.value); setPage(1) }}
            className="rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
              setSearchParams((prev) => {
                const next = new URLSearchParams(prev)
                if (e.target.value) next.set('status', e.target.value); else next.delete('status')
                return next
              })
            }}
            className="rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          {/* View switcher */}
          <div className="flex rounded-md border border-gray-300 dark:border-gray-700 overflow-hidden text-sm">
            <button
              onClick={() => setView('list')}
              className={`px-3 py-1.5 font-medium transition-colors ${
                view === 'list'
                  ? 'utano-primary text-white'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              List
            </button>
            <button
              onClick={() => setView('grid')}
              className={`px-3 py-1.5 font-medium border-l border-gray-300 dark:border-gray-700 transition-colors ${
                view === 'grid'
                  ? 'utano-primary text-white'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              Grid
            </button>
          </div>
        </div>
      )}

      {isLoading && <div className="text-sm text-gray-500 dark:text-gray-400">Loading...</div>}
      {error && <div className="text-sm text-red-600 dark:text-red-400">Failed to load appointments.</div>}
      {data && data.data.length === 0 && (
        <div className="text-sm text-gray-400 dark:text-gray-500">
          {onlyOverdue ? 'No overdue appointments.' : 'No appointments for this date.'}
        </div>
      )}

      {/* Grid view */}
      {effectiveView === 'grid' && (
        <DayGridView
          appointments={appointments}
          doctors={(doctorsData ?? []).map((d) => ({ id: d.id, name: d.fullName }))}
          today={today}
          nowTime={nowTime}
          date={date}
          onAction={(appt) => {
            if (appt.status === 'InProgress') {
              if (canOpenVisit && appt.visitId) navigate(`/consultations/${appt.visitId}`)
              return
            }
            if (ACTIVE_STATUSES.includes(appt.status)) openReschedule(appt)
          }}
          onSlotClick={(doctorId, doctorName, slotDate, startTime, endTime) => {
            setNewAppointmentState({ doctorId, doctorName, date: slotDate, startTime, endTime })
          }}
        />
      )}

      {/* List view — mobile cards */}
      {effectiveView === 'list' && appointments.length > 0 && (
        <div className="sm:hidden space-y-2">
          {appointments.map((appt) => {
            const overdue = appt.isOverdue
            return (
              <div key={appt.id} className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 dark:text-gray-100 truncate">{appt.patientName}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{appt.doctorName}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {overdue && (
                      <span className="text-xs px-1.5 py-0.5 rounded font-medium bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300">
                        Overdue
                      </span>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_COLORS[appt.status] ?? ''}`}>
                      {appt.status}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {onlyOverdue && <span className="font-medium">{appt.appointmentDate} · </span>}
                    {appt.startTime.slice(0, 5)} – {appt.endTime.slice(0, 5)}
                  </span>
                  {(ACTIVE_STATUSES.includes(appt.status) || appt.status === 'NoShow') && (
                    <div className="flex gap-3">
                      {appt.status === 'InProgress' ? (
                        canOpenVisit && appt.visitId && (
                          <button onClick={() => navigate(`/consultations/${appt.visitId}`)}
                            className="text-xs text-yellow-600 dark:text-yellow-400 hover:underline font-medium">
                            Open
                          </button>
                        )
                      ) : (
                        <>
                          {(appt.status === 'Scheduled' || appt.status === 'Confirmed') && (
                            <button onClick={() => checkInMutation.mutate(appt.id)} disabled={checkInMutation.isPending}
                              className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-medium disabled:opacity-50">
                              Check In
                            </button>
                          )}
                          {appt.status === 'CheckedIn' && canOpenVisit && (
                            <button onClick={() => navigate('/consultations/new', { state: { patientId: appt.patientId, patientName: appt.patientName, doctorId: appt.doctorId, doctorName: appt.doctorName, appointmentId: appt.id, visitDate: appt.appointmentDate } })}
                              className="text-xs text-green-600 dark:text-green-400 hover:underline font-medium">
                              Open Visit
                            </button>
                          )}
                          {appt.status === 'NoShow' && (
                            <button onClick={() => undoNoShowMutation.mutate(appt.id)} disabled={undoNoShowMutation.isPending}
                              className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-medium disabled:opacity-50">
                              Undo No-Show
                            </button>
                          )}
                          <button onClick={() => openReschedule(appt)}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline">Reschedule</button>
                          <button onClick={() => { setReassignId(appt.id); setReassignDoctorId('') }}
                            className="text-xs text-purple-600 dark:text-purple-400 hover:underline">Reassign</button>
                          <button onClick={() => setCancelId(appt.id)}
                            className="text-xs text-red-500 dark:text-red-400 hover:underline">Cancel</button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* List view — desktop table */}
      {effectiveView === 'list' && appointments.length > 0 && (
        <div className="utano-table-frame hidden sm:block bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 overflow-x-auto">
          <table aria-label="Appointments" className="utano-record-table w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <tr>
                {onlyOverdue && <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Date</th>}
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Time</th>
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Patient</th>
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Doctor</th>
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Type</th>
                <th scope="col" className="text-left px-4 py-2 font-medium text-gray-500 dark:text-gray-400">Status</th>
                <th scope="col" className="px-4 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => {
                const overdue = appt.isOverdue
                return (
                  <tr key={appt.id} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                    {onlyOverdue && (
                      <td className="px-4 py-2 text-gray-700 dark:text-gray-300 whitespace-nowrap">{appt.appointmentDate}</td>
                    )}
                    <td className="px-4 py-2 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                      {appt.startTime.slice(0, 5)} – {appt.endTime.slice(0, 5)}
                    </td>
                    <td className="px-4 py-2 font-semibold text-gray-900 dark:text-gray-100">{appt.patientName}</td>
                    <td className="px-4 py-2 text-gray-600 dark:text-gray-400">{appt.doctorName}</td>
                    <td className="px-4 py-2 text-gray-600 dark:text-gray-400">{appt.type}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-1.5">
                        {overdue && (
                          <span className="text-xs px-1.5 py-0.5 rounded font-medium bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 whitespace-nowrap">
                            Overdue
                          </span>
                        )}
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[appt.status] ?? ''}`}>
                          {appt.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      {(ACTIVE_STATUSES.includes(appt.status) || appt.status === 'NoShow') && (
                        <div className="flex items-center justify-end gap-3">
                          {appt.status === 'InProgress' ? (
                            canOpenVisit && appt.visitId && (
                              <button onClick={() => navigate(`/consultations/${appt.visitId}`)}
                                className="text-xs text-yellow-600 dark:text-yellow-400 hover:underline font-medium">
                                Open
                              </button>
                            )
                          ) : (
                            <>
                              {(appt.status === 'Scheduled' || appt.status === 'Confirmed') && (
                                <button onClick={() => checkInMutation.mutate(appt.id)} disabled={checkInMutation.isPending}
                                  className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-medium disabled:opacity-50">
                                  Check In
                                </button>
                              )}
                              {appt.status === 'CheckedIn' && canOpenVisit && (
                                <button onClick={() => navigate('/consultations/new', {
                                  state: { patientId: appt.patientId, patientName: appt.patientName, doctorId: appt.doctorId, doctorName: appt.doctorName, appointmentId: appt.id, visitDate: appt.appointmentDate }
                                })} className="text-xs text-green-600 dark:text-green-400 hover:underline font-medium">
                                  Open Visit
                                </button>
                              )}
                              {appt.status === 'NoShow' && (
                                <button onClick={() => undoNoShowMutation.mutate(appt.id)} disabled={undoNoShowMutation.isPending}
                                  className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-medium disabled:opacity-50">
                                  Undo No-Show
                                </button>
                              )}
                              <button onClick={() => openReschedule(appt)}
                                className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
                                Reschedule
                              </button>
                              <button onClick={() => { setReassignId(appt.id); setReassignDoctorId('') }}
                                className="text-xs text-purple-600 dark:text-purple-400 hover:underline">
                                Reassign
                              </button>
                              <button onClick={() => setCancelId(appt.id)}
                                className="text-xs text-red-500 dark:text-red-400 hover:underline">
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination (list view only) */}
      {effectiveView === 'list' && data && data.totalPages > 1 && (
        <div className="flex items-center gap-3">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={!data.hasPreviousPage}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md disabled:opacity-40 disabled:cursor-not-allowed">
            Previous
          </button>
          <span className="text-sm text-gray-500 dark:text-gray-400">Page {data.page} of {data.totalPages}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={!data.hasNextPage}
            className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-md disabled:opacity-40 disabled:cursor-not-allowed">
            Next
          </button>
        </div>
      )}

      {/* Reschedule modal */}
      {rescheduleId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Reschedule Appointment</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">New Date</label>
                <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)}
                  className={inputClass} min={todayISO()} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Start Time</label>
                  <input type="time" value={newStartTime} onChange={(e) => setNewStartTime(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">End Time</label>
                  <input type="time" value={newEndTime} onChange={(e) => setNewEndTime(e.target.value)} className={inputClass} />
                </div>
              </div>
            </div>
            {rescheduleMutation.isError && (
              <p className="text-xs text-red-600 dark:text-red-400">Failed to reschedule. Please try again.</p>
            )}
            <div className="flex justify-end gap-3">
              <button onClick={() => setRescheduleId(null)}
                className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800">
                Back
              </button>
              <button onClick={handleReschedule}
                disabled={!newDate || !newStartTime || !newEndTime || rescheduleMutation.isPending}
                className="px-4 py-2 text-sm utano-primary text-white rounded-md utano-primary-hover disabled:opacity-50 disabled:cursor-not-allowed">
                {rescheduleMutation.isPending ? 'Saving...' : 'Confirm Reschedule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reassign modal */}
      {reassignId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Reassign Appointment</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Select a doctor to reassign this appointment to.</p>
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Doctor</label>
              <select
                value={reassignDoctorId}
                onChange={(e) => setReassignDoctorId(e.target.value)}
                className={inputClass}
              >
                <option value="">— Select doctor —</option>
                {(doctorsData ?? []).map((d) => (
                  <option key={d.id} value={d.id}>{d.fullName}</option>
                ))}
              </select>
            </div>
            {reassignMutation.isError && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {(reassignMutation.error as Error)?.message ?? 'Failed to reassign. Please try again.'}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <button onClick={() => { setReassignId(null); setReassignDoctorId('') }}
                className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800">
                Back
              </button>
              <button onClick={handleReassign}
                disabled={!reassignDoctorId || reassignMutation.isPending}
                className="px-4 py-2 text-sm bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed">
                {reassignMutation.isPending ? 'Reassigning...' : 'Confirm Reassign'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel modal */}
      {cancelId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl p-6 w-full max-w-md space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Cancel Appointment</h3>
            <textarea value={cancelReason} onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation..." rows={3} className={inputClass} />
            <div className="flex justify-end gap-3">
              <button onClick={() => { setCancelId(null); setCancelReason('') }}
                className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800">
                Back
              </button>
              <button onClick={handleCancel} disabled={!cancelReason.trim() || cancelMutation.isPending}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed">
                {cancelMutation.isPending ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
