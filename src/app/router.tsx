import { Navigate, type RouteObject } from 'react-router'
import { lazy, Suspense } from 'react'
import { useAuth } from '@/shared/lib/auth/AuthContext'
import App from '@/App'
import { HomePage } from '@/features/public/HomePage'
import { ProtectedRoute } from '@/shared/lib/auth/ProtectedRoute'
import { SettingsLayout } from '@/features/settings/SettingsLayout'
import { PermissionGuard } from '@/shared/lib/auth/PermissionGuard'

const DashboardPage = lazy(() =>
  import('@/app/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const PatientsPage = lazy(() =>
  import('@/features/patients/PatientsPage').then((m) => ({ default: m.PatientsPage })),
)
const NewPatientModal = lazy(() =>
  import('@/features/patients/NewPatientModal').then((m) => ({ default: m.NewPatientModal })),
)
const PatientDetailModal = lazy(() =>
  import('@/features/patients/PatientDetailModal').then((m) => ({ default: m.PatientDetailModal })),
)
const PatientVisitsPage = lazy(() =>
  import('@/features/patients/PatientVisitsPage').then((m) => ({ default: m.PatientVisitsPage })),
)
const AppointmentsPage = lazy(() =>
  import('@/features/appointments/AppointmentsPage').then((m) => ({ default: m.AppointmentsPage })),
)
const WaitingRoomPage = lazy(() =>
  import('@/features/appointments/WaitingRoomPage').then((m) => ({ default: m.WaitingRoomPage })),
)
const ConsultationsPage = lazy(() =>
  import('@/features/consultations/ConsultationsPage').then((m) => ({ default: m.ConsultationsPage })),
)
const NewVisitPage = lazy(() =>
  import('@/features/consultations/NewVisitPage').then((m) => ({ default: m.NewVisitPage })),
)
const VisitDetailPage = lazy(() =>
  import('@/features/consultations/VisitDetailPage').then((m) => ({ default: m.VisitDetailPage })),
)
const BillingPage = lazy(() =>
  import('@/features/billing/BillingPage').then((m) => ({ default: m.BillingPage })),
)
const InvoiceDetailPage = lazy(() =>
  import('@/features/billing/InvoiceDetailPage'),
)
const InventoryPage = lazy(() =>
  import('@/features/inventory/InventoryPage').then((m) => ({ default: m.InventoryPage })),
)
const StockItemDetailPage = lazy(() =>
  import('@/features/inventory/StockItemDetailPage'),
)
const StockTakesPage = lazy(() =>
  import('@/features/inventory/StockTakesPage').then((m) => ({ default: m.StockTakesPage })),
)
const StockTakeDetailPage = lazy(() =>
  import('@/features/inventory/StockTakeDetailPage').then((m) => ({ default: m.StockTakeDetailPage })),
)
const ReportsPage = lazy(() =>
  import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })),
)
const ClaimsPage = lazy(() =>
  import('@/features/claims/ClaimsPage').then((m) => ({ default: m.ClaimsPage })),
)
const UsersPage = lazy(() =>
  import('@/features/settings/UsersPage').then((m) => ({ default: m.UsersPage })),
)
const RolesPage = lazy(() =>
  import('@/features/settings/RolesPage').then((m) => ({ default: m.RolesPage })),
)
const ServicePricingPage = lazy(() =>
  import('@/features/settings/ServicePricingPage').then((m) => ({ default: m.ServicePricingPage })),
)
const PracticePage = lazy(() =>
  import('@/features/settings/PracticePage').then((m) => ({ default: m.PracticePage })),
)
const BrandingPage = lazy(() =>
  import('@/features/settings/BrandingPage').then((m) => ({ default: m.BrandingPage })),
)
const DoctorsPageSettings = lazy(() =>
  import('@/features/doctors/DoctorsPage').then((m) => ({ default: m.DoctorsPage })),
)
const MedicalAidsPage = lazy(() =>
  import('@/features/medicalAids/MedicalAidsPage').then((m) => ({ default: m.MedicalAidsPage })),
)
const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
)
const ResetPasswordPage = lazy(() =>
  import('@/features/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
)
const VerifyEmailPage = lazy(() =>
  import('@/features/auth/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })),
)
const DispensaryPage = lazy(() =>
  import('@/features/dispensary/DispensaryPage').then((m) => ({ default: m.DispensaryPage })),
)
const AuditLogPage = lazy(() =>
  import('@/features/audit/AuditLogPage').then((m) => ({ default: m.AuditLogPage })),
)
const SetupPage = lazy(() =>
  import('@/features/setup/SetupPage').then((m) => ({ default: m.SetupPage })),
)
const FinancialPage = lazy(() =>
  import('@/features/financial/FinancialPage').then((m) => ({ default: m.FinancialPage })),
)
const SubscriptionPage = lazy(() =>
  import('@/features/settings/SubscriptionPage').then((m) => ({ default: m.SubscriptionPage })),
)

function withSuspense(element: React.ReactNode) {
  return <Suspense fallback={<div role="status" className="utano-card p-6 utano-subtle">Loading workspace…</div>}>{element}</Suspense>
}

function withPermission(permission: string | string[], element: React.ReactNode) {
  return <PermissionGuard permission={permission}>{element}</PermissionGuard>
}

function SettingsRedirect() {
  const { hasPermission } = useAuth()
  if (hasPermission('settings.users.view')) return <Navigate to="users" replace />
  if (hasPermission('settings.roles')) return <Navigate to="roles" replace />
  if (hasPermission('settings.staff.view')) return <Navigate to="staff" replace />
  if (hasPermission('settings.practice')) return <Navigate to="practice" replace />
  if (hasPermission('settings.billing_config.view')) return <Navigate to="service-pricing" replace />
  if (hasPermission('settings.medical_aids')) return <Navigate to="medical-aids" replace />
  if (hasPermission('settings.branding')) return <Navigate to="branding" replace />
  if (hasPermission('settings.subscription')) return <Navigate to="subscription" replace />
  return <Navigate to="/dashboard" replace />
}

export const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  {
    path: '/login',
    element: withSuspense(<LoginPage />),
  },
  {
    path: '/forgot-password',
    element: withSuspense(<ForgotPasswordPage />),
  },
  {
    path: '/reset-password',
    element: withSuspense(<ResetPasswordPage />),
  },
  {
    path: '/verify-email',
    element: withSuspense(<VerifyEmailPage />),
  },
  {
    path: '/setup',
    element: withSuspense(<SetupPage />),
  },
  {
    element: <App />,
    children: [
      {
        element: <ProtectedRoute />,
        children: [
          { path: '/dashboard', element: withSuspense(<DashboardPage />) },
          {
            path: 'patients',
            element: withPermission('patients.view', withSuspense(<PatientsPage />)),
            children: [
              { path: 'new', element: withPermission('patients.create', withSuspense(<NewPatientModal />)) },
            ],
          },
          { path: 'patients/:id', element: withPermission('patients.view', withSuspense(<PatientDetailModal />)) },
          { path: 'patients/:id/visits', element: withPermission('patients.view', withSuspense(<PatientVisitsPage />)) },
          { path: 'waiting-room', element: withPermission('appointments.view', withSuspense(<WaitingRoomPage />)) },
          { path: 'appointments', element: withPermission('appointments.view', withSuspense(<AppointmentsPage />)) },
          { path: 'consultations', element: withPermission(['clinical_notes.view', 'triage.create'], withSuspense(<ConsultationsPage />)) },
          { path: 'consultations/new', element: withPermission('clinical_notes.create', withSuspense(<NewVisitPage />)) },
          { path: 'consultations/:id', element: withPermission(['clinical_notes.view', 'triage.create'], withSuspense(<VisitDetailPage />)) },
          { path: 'billing', element: withPermission('billing.view', withSuspense(<BillingPage />)) },
          { path: 'billing/:id', element: withPermission('billing.view', withSuspense(<InvoiceDetailPage />)) },
          { path: 'inventory', element: withPermission('inventory.view', withSuspense(<InventoryPage />)) },
          { path: 'inventory/stock-takes', element: withPermission('inventory.view', withSuspense(<StockTakesPage />)) },
          { path: 'inventory/stock-takes/:id', element: withPermission('inventory.view', withSuspense(<StockTakeDetailPage />)) },
          { path: 'inventory/:id', element: withPermission('inventory.view', withSuspense(<StockItemDetailPage />)) },
          { path: 'dispensary', element: withPermission('dispensary.view', withSuspense(<DispensaryPage />)) },
          { path: 'reports', element: withPermission('reports.view', withSuspense(<ReportsPage />)) },
          { path: 'claims', element: withPermission('claims.view', withSuspense(<ClaimsPage />)) },
          { path: 'admin/audit-log', element: withPermission('settings.roles', withSuspense(<AuditLogPage />)) },
          { path: 'financial', element: withPermission('billing.view', withSuspense(<FinancialPage />)) },
          {
            path: 'settings',
            element: <SettingsLayout />,
            children: [
              { index: true, element: <SettingsRedirect /> },
              { path: 'users', element: withPermission('settings.users.view', withSuspense(<UsersPage />)) },
              { path: 'roles', element: withPermission('settings.roles', withSuspense(<RolesPage />)) },
              { path: 'staff', element: withPermission('settings.staff.view', withSuspense(<DoctorsPageSettings />)) },
              { path: 'medical-aids', element: withPermission('settings.medical_aids', withSuspense(<MedicalAidsPage />)) },
              { path: 'service-pricing', element: withPermission('settings.billing_config.view', withSuspense(<ServicePricingPage />)) },
              { path: 'practice', element: withPermission('settings.practice', withSuspense(<PracticePage />)) },
              { path: 'branding', element: withPermission('settings.branding', withSuspense(<BrandingPage />)) },
              { path: 'subscription', element: withPermission('settings.subscription', withSuspense(<SubscriptionPage />)) },
            ],
          },
        ],
      },
    ],
  },
]
