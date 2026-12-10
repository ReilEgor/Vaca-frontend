import { useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Muted, Page } from '@/components/common'
import { AdminPage } from '@/pages/admin/AdminPage'
import { AnalyticsPage } from '@/pages/Analytics'
import { PricingPage } from '@/pages/Pricing'
import { ProfilePage } from '@/pages/Profile'
import { ComparePage, VacanciesPage, VacancyPage } from '@/pages/Vacancies'
import { initAuth, login, register } from '@/lib/auth'
import { useAuthStore } from '@/store/auth.store'
import { useCompareStore } from '@/store/compare.store'

const LINKS = [
  ['/vacancies', 'Vacancies'],
  ['/analytics', 'Analytics'],
  ['/pricing', 'Subscription'],
  ['/compare', 'Compare Jobs'],
]

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-2 ${isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground'}`

function Navigation() {
  const user = useAuthStore((s) => s.user)
  const compared = useCompareStore((s) => s.ids.length)
  const name = user?.name || user?.email || ''
  return (
    <header className="flex flex-wrap items-center gap-x-7 gap-y-3 border-b bg-card px-4 py-4 sm:px-8">
      <Link to="/" className="text-[22px] font-extrabold">
        Vaca<span className="text-primary">.</span>
      </Link>
      <nav className="flex flex-wrap gap-1.5 text-sm font-semibold">
        {LINKS.map(([to, label]) => (
          <NavLink key={to} to={to} className={navClass}>
            {to === '/compare' && compared > 0 ? `${label} · ${compared}` : label}
          </NavLink>
        ))}
        {user && user.role !== 'user' && (
          <NavLink to="/admin" className={navClass}>
            Management
          </NavLink>
        )}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        {user ? (
          <Link to="/profile" className="flex items-center gap-2.5 text-sm font-semibold">
            <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-primary uppercase text-primary-foreground">
              {name.charAt(0)}
            </span>
            {name}
          </Link>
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
function Protected({ children, staff = false }: Readonly<{ children: ReactNode; staff?: boolean }>) {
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
    <main className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-8">
      <section className="space-y-5 rounded-2xl border bg-card px-6 py-12 sm:px-12">
        <h1 className="max-w-2xl text-4xl font-extrabold tracking-tight">IT jobs from every source in one place</h1>
        <p className="max-w-xl text-muted-foreground">
          Search aggregated vacancies, compare offers, follow the market and get notified about new matches.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="lg">
            <Link to="/vacancies">Find vacancies</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link to="/analytics">Explore the market</Link>
          </Button>
        </div>
      </section>
    </main>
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
        <Route path="/admin/*" element={<Protected staff><AdminPage /></Protected>} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  )
}
