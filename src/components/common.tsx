import type { ReactNode, SelectHTMLAttributes } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
    </main>
  )
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
  )
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm" />
}

export function Muted({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}

// QueryState renders the loading and error states shared by every list.
export function QueryState({ loading, error }: { loading: boolean; error: Error | null }) {
  if (loading) return <Muted>Loading…</Muted>
  if (error) return <p className="text-sm text-destructive">{error.message}</p>
  return null
}
