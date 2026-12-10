import type { ReactNode, SelectHTMLAttributes } from 'react'
import { NavLink } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function Page({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <main className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
      {children}
    </main>
  )
}

export function Panel({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-bold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
  )
}

export function Select(props: Readonly<SelectHTMLAttributes<HTMLSelectElement>>) {
  return <select {...props} className="h-11 w-full rounded-[10px] border border-input bg-card px-3 text-sm" />
}

export function Muted({ children }: Readonly<{ children: ReactNode }>) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}

const PILL = 'rounded-[10px] px-3 py-2.5 text-sm font-semibold'

// SideNavLayout is a section menu on the left and the chosen section on the right.
export function SideNavLayout({ links, children }: Readonly<{ links: { to: string; label: string; end?: boolean }[]; children: ReactNode }>) {
  return (
    <div className="grid items-start gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
      <nav className="flex flex-col gap-1 rounded-2xl border bg-card p-3">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) => `${PILL} ${isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-secondary'}`}
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0 space-y-4">{children}</div>
    </div>
  )
}

// QueryState renders the loading and error states shared by every list.
export function QueryState({ loading, error }: Readonly<{ loading: boolean; error: Error | null }>) {
  if (loading) return <Muted>Loading…</Muted>
  if (error) return <p className="text-sm text-destructive">{error.message}</p>
  return null
}
