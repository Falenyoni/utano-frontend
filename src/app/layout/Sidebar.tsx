import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { LayoutDashboard, CalendarDays, UsersRound, ContactRound, Stethoscope, Pill, ReceiptText, ShieldCheck, Wallet, Package, ChartNoAxesCombined, History, Settings, PanelLeftClose, PanelLeftOpen, X, type LucideIcon } from 'lucide-react'
import { useAuth } from '@/shared/lib/auth/AuthContext'
import { useFeatures } from '@/shared/lib/features/FeaturesContext'
import { getBranding } from '@/features/settings/rbacApi'
import { UtanoBrand } from '@/shared/components/UtanoBrand'

interface NavItem { to: string; label: string; icon: LucideIcon; permission?: string | string[]; feature?: string; end?: boolean }
const groups: { label: string; items: NavItem[] }[] = [
  { label: 'Workspace', items: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/appointments', label: 'Appointments', icon: CalendarDays, permission: 'appointments.view' },
    { to: '/waiting-room', label: 'Waiting room', icon: UsersRound, permission: 'appointments.view' },
  ] },
  { label: 'Clinical', items: [
    { to: '/patients', label: 'Patients', icon: ContactRound, permission: 'patients.view' },
    { to: '/consultations', label: 'Consultations', icon: Stethoscope, permission: ['clinical_notes.view', 'triage.create'], feature: 'clinical_notes' },
    { to: '/dispensary', label: 'Dispensary', icon: Pill, permission: 'dispensary.view', feature: 'clinical_notes' },
  ] },
  { label: 'Finance', items: [
    { to: '/billing', label: 'Billing', icon: ReceiptText, permission: 'billing.view', feature: 'billing' },
    { to: '/claims', label: 'Medical aid claims', icon: ShieldCheck, permission: 'claims.view', feature: 'billing' },
    { to: '/financial', label: 'Financial', icon: Wallet, permission: 'billing.view', feature: 'billing' },
  ] },
  { label: 'Management', items: [
    { to: '/inventory', label: 'Inventory', icon: Package, permission: 'inventory.view', feature: 'inventory' },
    { to: '/reports', label: 'Reports', icon: ChartNoAxesCombined, permission: 'reports.view', feature: 'reports' },
    { to: '/admin/audit-log', label: 'Audit log', icon: History, permission: 'settings.roles' },
    { to: '/settings', label: 'Settings', icon: Settings, permission: ['settings.users.view','settings.roles','settings.staff.view','settings.practice','settings.billing_config.view','settings.medical_aids','settings.branding','settings.subscription'] },
  ] },
]

export const navigationGroups = groups

function NavContent({ collapsed, onToggle, mobile = false, onClose }: { collapsed: boolean; onToggle: () => void; mobile?: boolean; onClose?: () => void }) {
  const { user, hasPermission, isAuthenticated } = useAuth()
  const { hasFeature } = useFeatures()
  const { data: branding } = useQuery({
    queryKey: ['branding'], queryFn: getBranding, enabled: isAuthenticated,
    staleTime: 45 * 60 * 1000, refetchInterval: 45 * 60 * 1000,
  })
  const logoUrl = branding ? branding.logoUrl : user?.logoUrl
  const visible = groups.map(g => ({ ...g, items: g.items.filter(item => (!item.permission || (Array.isArray(item.permission) ? item.permission.some(hasPermission) : hasPermission(item.permission))) && (!item.feature || hasFeature(item.feature))) })).filter(g => g.items.length)
  return <>
    <div className={'flex items-center gap-3 border-b border-white/10 px-4 py-5 ' + (collapsed ? 'justify-center' : 'justify-between')}>
      <UtanoBrand compact={collapsed} />
      {mobile && <button type="button" aria-label="Close navigation" className="rounded-lg p-2 hover:bg-white/10" onClick={onClose}><X size={20} /></button>}
    </div>
    <div className={'flex items-center gap-3 mx-3 my-4 p-2 rounded-xl bg-white/7 ' + (collapsed ? 'justify-center' : '')} title={user?.practiceName}>
      {logoUrl ? <img src={logoUrl} alt="" className="h-9 w-9 rounded-lg object-contain bg-white" /> : <span className="shrink-0 h-9 w-9 grid place-items-center rounded-lg utano-primary font-semibold">{user?.practiceName?.[0]?.toUpperCase() ?? 'U'}</span>}
      {!collapsed && <div className="min-w-0"><p className="text-sm font-semibold text-white truncate">{user?.practiceName ?? 'Practice'}</p><p className="text-xs text-slate-300">Practice workspace</p></div>}
    </div>
    <nav className="flex-1 min-h-0 px-3 pb-4 overflow-y-auto" aria-label="Practice navigation">
      {visible.map(group => <div key={group.label} className="mb-4">
        {!collapsed && <p className="nav-group-label">{group.label}</p>}
        {collapsed && <hr className="border-white/10 my-2" />}
        {group.items.map(({ to, label, icon: Icon, end }) =>
          <NavLink key={to} to={to} end={end} title={collapsed ? label : undefined} aria-label={label} className={'nav-link ' + (collapsed ? 'justify-center px-0!' : '')}>
            <Icon size={19} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />{!collapsed && label}
          </NavLink>)}
      </div>)}
    </nav>
    {!mobile && <div className="border-t border-white/10 p-3">
      <button type="button" onClick={onToggle} className={'nav-link w-full ' + (collapsed ? 'justify-center' : '')} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
        {collapsed ? <PanelLeftOpen size={19} /> : <><PanelLeftClose size={19} /> Collapse sidebar</>}
      </button>
    </div>}
  </>
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => { onClose() }, [location.pathname, onClose])
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)")
    const closeOnDesktop = () => { if (desktop.matches) onClose() }
    desktop.addEventListener("change", closeOnDesktop)
    return () => desktop.removeEventListener("change", closeOnDesktop)
  }, [onClose])
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])
  return <>
    <aside className={'utano-nav hidden md:flex h-dvh shrink-0 flex-col transition-[width] ' + (collapsed ? 'w-[76px]' : 'w-64')}>
      <NavContent collapsed={collapsed} onToggle={() => setCollapsed(v => !v)} />
    </aside>
    <dialog ref={dialogRef} onCancel={e => { e.preventDefault(); onClose() }} onClick={e => { if (e.target === e.currentTarget) onClose() }} aria-label="Practice navigation" className="md:hidden fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent backdrop:bg-black/50">
      {open && <aside className="utano-nav flex h-dvh w-[min(85vw,300px)] flex-col shadow-xl"><NavContent collapsed={false} mobile onToggle={() => {}} onClose={onClose} /></aside>}
    </dialog>
  </>
}
