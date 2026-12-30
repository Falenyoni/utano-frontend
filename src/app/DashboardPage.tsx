import { Link } from 'react-router'
import { useQuery, useQueries } from '@tanstack/react-query'
import { CalendarDays, CircleAlert, Clock, ClipboardList, Package, ReceiptText, Users, UserPlus, RefreshCw, Stethoscope, type LucideIcon } from 'lucide-react'
import { localDateISO } from '@/shared/lib/dates/localDate'
import { useAuth } from '@/shared/lib/auth/AuthContext'
import { useFeatures } from '@/shared/lib/features/FeaturesContext'
import { usePatients } from '@/features/patients/usePatients'
import { getAppointments } from '@/features/appointments/appointmentsApi'
import { useAppointments } from '@/features/appointments/useAppointments'
import { useVisits } from '@/features/consultations/useVisits'
import { getInvoices } from '@/features/billing/billingApi'
import { getStockItems } from '@/features/inventory/inventoryApi'
import { APPOINTMENT_STATUSES, dashboardAccess } from './dashboardModel'

type CountQuery = { data?: {totalCount: number}; isError: boolean; isPending: boolean; refetch: () => unknown }

function Metric({ label, query, icon: Icon, to, detail }: {label: string; query: CountQuery; icon: LucideIcon; to: string; detail: string}) {
  return <section className="utano-card p-5 min-w-0">
    <div className="flex items-start justify-between gap-2"><p className="text-sm utano-subtle font-medium">{label}</p><span className="utano-icon-tile"><Icon size={20}/></span></div>
    <p className="text-3xl font-semibold mt-4 tabular-nums">{query.isError ? 'Unavailable' : query.isPending ? 'Loading' : query.data?.totalCount ?? 'Unavailable'}</p>
    <p className="text-xs utano-subtle mt-2">{detail}</p>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><Link to={to} className="utano-link text-sm font-medium">View details</Link>
      {query.isError && <button onClick={() => void query.refetch()} className="text-xs utano-link flex items-center gap-1"><RefreshCw size={13}/> Retry</button>}</div>
  </section>
}

export function DashboardPage() {
  const { user, hasPermission } = useAuth()
  const { hasFeature } = useFeatures()
  const access = dashboardAccess(hasPermission, hasFeature)
  const today = localDateISO()
  const patients = usePatients({ page: 1, pageSize: 1 }, { enabled: access.patients })
  const appointments = useAppointments({ date: today, pageSize: 1 }, { enabled: access.appointments })
  const overdue = useAppointments({ onlyOverdue: true, pageSize: 1 }, { enabled: access.appointments })
  const statusQueries = useQueries({ queries: APPOINTMENT_STATUSES.map(({ status }) => ({
    queryKey: ['appointments', { date: today, status, pageSize: 1 }],
    queryFn: () => getAppointments({ date: today, status, pageSize: 1 }),
    enabled: access.appointments,
  })) })
  const waiting = statusQueries[2]
  const visits = useVisits({ date: today, pageSize: 5 }, { enabled: access.clinical })
  const invoices = useQuery({ queryKey: ['invoices', { outstanding: true, pageSize: 1 }], queryFn: () => getInvoices({ outstanding: true, pageSize: 1 }), enabled: access.billing })
  const stock = useQuery({ queryKey: ['stock-items', { lowStockOnly: true, activeOnly: true, pageSize: 1 }], queryFn: () => getStockItems({ lowStockOnly: true, activeOnly: true, pageSize: 1 }), enabled: access.inventory })
  const metrics = [
    { allowed: access.appointments, label: 'Appointments today', query: appointments, icon: CalendarDays, to: '/appointments', detail: 'All appointment statuses' },
    { allowed: access.appointments, label: 'Checked in', query: waiting, icon: Clock, to: '/waiting-room', detail: 'Patients checked in today' },
    { allowed: access.clinical, label: 'Visits today', query: visits, icon: Stethoscope, to: '/consultations', detail: 'Consultations opened today' },
    { allowed: access.patients, label: 'Registered patients', query: patients, icon: Users, to: '/patients', detail: 'All patient records' },
    { allowed: access.appointments, label: 'Overdue appointments', query: overdue, icon: CircleAlert, to: '/appointments?overdue=1', detail: 'Across all dates' },
    { allowed: access.billing, label: 'Outstanding invoices', query: invoices, icon: ReceiptText, to: '/billing?outstanding=1', detail: 'Invoices with outstanding balances' },
    { allowed: access.inventory, label: 'Low stock items', query: stock, icon: Package, to: '/inventory?lowStock=1', detail: 'Active items below reorder level' },
  ].filter(m => m.allowed)
  const actions = [
    { allowed: hasPermission('patients.create') && access.patients, to: '/patients/new', label: 'Register patient', icon: UserPlus },
    { allowed: access.appointments, to: '/appointments', label: 'Appointments', icon: CalendarDays },
    { allowed: access.appointments, to: '/waiting-room', label: 'Waiting room', icon: Clock },
    { allowed: access.clinical, to: '/consultations', label: 'Consultations', icon: Stethoscope },
    { allowed: access.billing, to: '/billing', label: 'Billing', icon: ReceiptText },
  ].filter(a => a.allowed)
  const max = Math.max(1, ...statusQueries.map(q => q.data?.totalCount ?? 0))
  return <div className="space-y-7">
    <section className="utano-card relative overflow-hidden p-6 sm:p-8 border-l-4!" style={{ borderLeftColor: 'var(--color-primary)' }}>
      <p className="text-sm utano-subtle">{new Intl.DateTimeFormat('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</p>
      <h2 className="text-3xl sm:text-4xl font-semibold mt-2 tracking-tight">Welcome{user?.fullName ? ', '+user.fullName.split(' ')[0] : ''}.</h2>
      <p className="utano-subtle mt-2">Your practice overview and daily tasks.</p>
      {actions.length > 0 && <div className="flex flex-wrap gap-2 mt-6">{actions.map(({to,label,icon:Icon},i) => <Link key={to} to={to} className={i===0?'utano-primary rounded-lg px-4 py-2.5 text-sm font-medium flex items-center gap-2':'utano-outline rounded-lg px-4 py-2.5 text-sm font-medium flex items-center gap-2'}><Icon size={17}/>{label}</Link>)}</div>}
    </section>
    {metrics.length > 0 ? <section><h3 className="text-lg font-semibold mb-3">Practice at a glance</h3><div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">{metrics.map((metric) => <Metric key={metric.label} {...metric}/>)}</div></section> : <p className="utano-card p-5 utano-subtle">Use the navigation to open the modules available to your account.</p>}
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {access.appointments && <section className="utano-card p-6">
        <div className="flex items-center justify-between gap-3 mb-6"><h3 className="font-semibold flex items-center gap-2"><CalendarDays size={19}/> Today's appointment status</h3><Link to="/appointments" className="utano-link text-sm">Schedule</Link></div>
        <div className="space-y-4">{APPOINTMENT_STATUSES.map(({label,color,status},i) => { const q = statusQueries[i]; const count = q.isError ? undefined : q.data?.totalCount; return <div key={status} className="grid grid-cols-[100px_1fr_76px] items-center gap-3 text-sm"><span className="utano-subtle">{label}</span><div className="h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">{count !== undefined && <div className={'h-full rounded-full '+color} style={{width: count/max*100+'%'}}/>}</div><span className="text-right tabular-nums">{q.isError?'Unavailable':count ?? 'Loading'}</span></div>})}</div>
        {statusQueries.some(q => q.isError) && <button className="utano-link text-sm mt-5" onClick={() => statusQueries.forEach(q => {if(q.isError) void q.refetch()})}>Retry unavailable counts</button>}
      </section>}
      {access.clinical && <section className="utano-card p-6">
        <div className="flex items-center justify-between gap-3 mb-4"><h3 className="font-semibold flex items-center gap-2"><ClipboardList size={19}/> Recent visits today</h3><Link to="/consultations" className="utano-link text-sm">View all</Link></div>
        {visits.isError ? <p className="text-sm text-red-600 dark:text-red-400">Unable to load visits. <button onClick={() => void visits.refetch()} className="underline">Retry</button></p> : visits.isPending ? <p className="utano-subtle text-sm">Loading visits...</p> : !visits.data?.data.length ? <p className="utano-subtle text-sm">No visits recorded today.</p> : <ul className="divide-y divide-gray-200 dark:divide-gray-800">{visits.data.data.map(v => <li key={v.id}><Link to={'/consultations/'+v.id} className="flex justify-between gap-3 py-4 items-center"><div className="min-w-0"><p className="font-medium truncate">{v.patientName}</p><p className="text-sm utano-subtle truncate">{v.doctorName}</p></div><span className="text-xs rounded-full px-2.5 py-1 bg-gray-100 dark:bg-gray-800">{v.status === 'InProgress' ? 'In progress' : v.status}</span></Link></li>)}</ul>}
      </section>}
    </div>
  </div>
}
