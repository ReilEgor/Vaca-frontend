import { useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { CircleUser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Muted, Page } from '@/components/common'
import { AdminPage } from '@/pages/Admin'
import { AnalyticsPage } from '@/pages/Analytics'
import { PricingPage } from '@/pages/Pricing'
import { ProfilePage } from '@/pages/Profile'
import { ComparePage, VacanciesPage, VacancyPage } from '@/pages/Vacancies'
import { initAuth, login, register } from '@/lib/auth'
import { useAuthStore } from '@/store/auth.store'

const LINKS = [
  ['/vacancies', 'Vacancies'],
  ['/analytics', 'Analytics'],
  ['/pricing', 'Subscription'],
  ['/compare', 'Compare Jobs'],
]

function Navigation() {
  const user = useAuthStore((s) => s.user)
  return (
    <header className="flex flex-wrap items-center gap-4 border-b px-6 py-3">
      <Link to="/" className="text-lg font-bold">
        Vaca
      </Link>
      <nav className="flex flex-wrap gap-4 text-sm">
        {LINKS.map(([to, label]) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'font-semibold' : 'text-muted-foreground')}>
            {label}
          </NavLink>
        ))}
        {user && user.role !== 'user' && (
          <NavLink to="/admin" className={({ isActive }) => (isActive ? 'font-semibold' : 'text-muted-foreground')}>
            Management
          </NavLink>
        )}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        {user ? (
          <Button asChild variant="ghost">
            <Link to="/profile">
              <CircleUser /> {user.name || user.email}
            </Link>
          </Button>
        ) : (
          <>
            <Button variant="outline" onClick={() => login()}>
              Login
            </Button>
            <Button onClick={() => register()}>Sign Up</Button>
          </>
        )}
      </div>
    </header>
  )
}

// Protected sends a guest to the login page and returns them afterwards.
function Protected({ children, staff = false }: { children: ReactNode; staff?: boolean }) {
  const user = useAuthStore((s) => s.user)
  useEffect(() => {
    if (!user) void login()
  }, [user])
  if (!user) return null
  if (staff && user.role === 'user') {
    return (
      <Page title="Access denied">
        <Muted>This section is for managers and administrators.</Muted>
      </Page>
    )
  }
  return children
}

function Home() {
  return (
    <Page title="IT jobs from every source in one place">
      <Muted>Search aggregated vacancies, compare offers, follow the market and get notified about new matches.</Muted>
      <div className="flex gap-2">
        <Button asChild>
          <Link to="/vacancies">Find vacancies</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/analytics">Explore the market</Link>
        </Button>
      </div>
    </Page>
  )
}

export default function App() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    void initAuth().then(() => setReady(true))
  }, [])

  if (!ready) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>

  return (
    <BrowserRouter>
      <Navigation />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/vacancies" element={<Protected><VacanciesPage /></Protected>} />
        <Route path="/vacancies/:id" element={<Protected><VacancyPage /></Protected>} />
        <Route path="/compare" element={<Protected><ComparePage /></Protected>} />
        <Route path="/profile/*" element={<Protected><ProfilePage /></Protected>} />
        <Route path="/admin" element={<Protected staff><AdminPage /></Protected>} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  )
}
