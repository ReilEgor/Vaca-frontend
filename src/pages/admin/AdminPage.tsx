import { Navigate, Route, Routes } from 'react-router-dom'
import { Page, SideNavLayout } from '@/components/common'
import { AnalyticsRulesSection } from '@/pages/admin/AnalyticsRules'
import { BillingSection } from '@/pages/admin/Billing'
import { IntegrationsSection } from '@/pages/admin/Integrations'
import { NotificationsSection } from '@/pages/admin/Notifications'
import { ReportSection } from '@/pages/admin/Report'
import { ScraperSection } from '@/pages/admin/Scraper'
import { SystemSection } from '@/pages/admin/System'
import { UsersSection } from '@/pages/admin/Users'
import { VacanciesSection } from '@/pages/admin/Vacancies'
import { useAuthStore } from '@/store/auth.store'

// The server checks the role of every request; hiding a section here is only convenience.
const SECTIONS = [
  { path: 'users', label: 'Users', element: <UsersSection /> },
  { path: 'vacancies', label: 'Vacancies', element: <VacanciesSection /> },
  { path: 'scraper', label: 'Scraper', element: <ScraperSection /> },
  { path: 'notifications', label: 'Notifications', element: <NotificationsSection /> },
  { path: 'report', label: 'Report', element: <ReportSection /> },
  { path: 'analytics', label: 'Analytics rules', element: <AnalyticsRulesSection />, adminOnly: true },
  { path: 'billing', label: 'Billing', element: <BillingSection />, adminOnly: true },
  { path: 'integrations', label: 'Integrations', element: <IntegrationsSection />, adminOnly: true },
  { path: 'system', label: 'System', element: <SystemSection />, adminOnly: true },
]

export function AdminPage() {
  const isAdmin = useAuthStore((s) => s.user?.role) === 'admin'
  const sections = SECTIONS.filter((s) => isAdmin || !s.adminOnly)

  return (
    <Page title="Management">
      <SideNavLayout links={sections.map((s) => ({ to: `/admin/${s.path}`, label: s.label }))}>
        <Routes>
          {sections.map((s) => (
            <Route key={s.path} path={s.path} element={s.element} />
          ))}
          <Route path="*" element={<Navigate to="/admin/users" replace />} />
        </Routes>
      </SideNavLayout>
    </Page>
  )
}
