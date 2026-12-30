export const APPOINTMENT_STATUSES = [
  { status: 'Scheduled', label: 'Scheduled', color: 'bg-slate-400' },
  { status: 'Confirmed', label: 'Confirmed', color: 'bg-sky-500' },
  { status: 'CheckedIn', label: 'Checked in', color: 'bg-teal-500' },
  { status: 'InProgress', label: 'In progress', color: 'bg-amber-500' },
  { status: 'Completed', label: 'Completed', color: 'bg-emerald-600' },
  { status: 'Cancelled', label: 'Cancelled', color: 'bg-slate-500' },
  { status: 'NoShow', label: 'No show', color: 'bg-rose-500' },
] as const

export function dashboardAccess(hasPermission: (key: string) => boolean, hasFeature: (key: string) => boolean) {
  return {
    patients: hasPermission('patients.view'),
    appointments: hasPermission('appointments.view'),
    clinical: hasFeature('clinical_notes') && (hasPermission('clinical_notes.view') || hasPermission('triage.create')),
    billing: hasFeature('billing') && hasPermission('billing.view'),
    inventory: hasFeature('inventory') && hasPermission('inventory.view'),
  }
}
