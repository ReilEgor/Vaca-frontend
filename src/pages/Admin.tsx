import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Page, Panel, QueryState } from '@/components/common'
import { api, query } from '@/lib/api'
import { queryClient } from '@/lib/query-client'
import { useAuthStore } from '@/store/auth.store'
import type { List, Profile, ScrapeRun } from '@/types'

export function AdminPage() {
  const role = useAuthStore((s) => s.user?.role)
  const [search, setSearch] = useState('')
  const users = useQuery({
    queryKey: ['admin-users', search],
    queryFn: () => api.get<List<Profile>>(`/admin/users${query({ search, limit: 50 })}`),
  })
  const runs = useQuery({ queryKey: ['runs'], queryFn: () => api.get<{ items: ScrapeRun[] }>('/catalog/runs?months=1') })
  const delivery = useQuery({
    queryKey: ['delivery'],
    queryFn: () => api.get<{ pending: number; sent: number; failed: number }>('/notifications/admin/stats'),
  })
  const action = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
    onError: (error: Error) => toast.error(error.message),
  })

  return (
    <Page title="Management">
      <Panel title="Users">
        <Input placeholder="Search by e-mail or name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <QueryState loading={users.isLoading} error={users.error} />
        {users.data?.items.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm">
            <span>
              {u.email || u.id} · {u.role} · {u.plan} · {u.status}
            </span>
            <span className="flex gap-1">
              <Button size="sm" variant="outline" onClick={() => action.mutate(() => api.put(`/admin/users/${u.id}/plan`, { plan: u.plan === 'pro' ? 'default' : 'pro' }))}>
                {u.plan === 'pro' ? 'Set Default' : 'Set Pro'}
              </Button>
              {u.status === 'active' ? (
                <Button size="sm" variant="outline" onClick={() => action.mutate(() => api.post(`/admin/users/${u.id}/block`))}>
                  Block
                </Button>
              ) : (
                role === 'admin' && (
                  <Button size="sm" variant="outline" onClick={() => action.mutate(() => api.post(`/admin/users/${u.id}/unblock`))}>
                    Unblock
                  </Button>
                )
              )}
              {role === 'admin' && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => window.confirm(`Delete ${u.email}?`) && action.mutate(() => api.delete(`/admin/users/${u.id}`))}
                >
                  Delete
                </Button>
              )}
            </span>
          </div>
        ))}
      </Panel>
      <Panel title="Notification delivery">
        <QueryState loading={delivery.isLoading} error={delivery.error} />
        {delivery.data && (
          <Muted>
            Sent {delivery.data.sent} · pending {delivery.data.pending} · failed {delivery.data.failed}
          </Muted>
        )}
      </Panel>
      <Panel title="Scraper runs">
        <QueryState loading={runs.isLoading} error={runs.error} />
        {runs.data?.items?.length === 0 && <Muted>No runs in the last month.</Muted>}
        {runs.data?.items?.map((r) => (
          <p key={r.id} className="text-sm">
            {new Date(r.started_at).toLocaleString()} · {r.source} · {r.status} · found {r.found} · requests {r.requests} (failed{' '}
            {r.failed_requests}) · parse errors {r.parse_errors}
          </p>
        ))}
      </Panel>
    </Page>
  )
}
