import { useState, type SyntheticEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Panel, QueryState, Select } from '@/components/common'
import { NewManager } from '@/pages/admin/NewManager'
import { RefundForm } from '@/pages/admin/RefundForm'
import { Pager, Table } from '@/pages/admin/shared'
import { dateTime, money, useAdminAction } from '@/pages/admin/utils'
import { api, query } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import type { Billing, List, Profile, Transaction } from '@/types'
import type { Activity } from '@/types/admin'

const PAGE = 20

function UserDetails({ user, onClose }: Readonly<{ user: Profile; onClose: () => void }>) {
  const role = useAuthStore((s) => s.user?.role)
  const self = useAuthStore((s) => s.user?.id) === user.id
  const [days, setDays] = useState('7')
  const action = useAdminAction('admin-users', 'admin-subscription', 'admin-transactions', 'admin-activity')
  // A deletion refreshes only the list: asking again about the deleted account would fail.
  const removal = useAdminAction('admin-users')

  const activity = useQuery({
    queryKey: ['admin-activity', user.id],
    queryFn: () => api.get<List<Activity>>(`/admin/users/${user.id}/activity?limit=30`),
  })
  const billing = useQuery({
    queryKey: ['admin-subscription', user.id],
    queryFn: () => api.get<Billing>(`/billing/manage/users/${user.id}/subscription`),
  })
  const transactions = useQuery({
    queryKey: ['admin-transactions', user.id],
    queryFn: () => api.get<List<Transaction>>(`/billing/manage/users/${user.id}/transactions?limit=50`),
  })

  const grant = (event: SyntheticEvent) => {
    event.preventDefault()
    action.mutate({
      run: () => api.post(`/billing/manage/users/${user.id}/grant`, { days: Number(days) }),
      done: 'Premium access granted',
    })
  }

  return (
    <Panel title={user.email || user.id}>
      <Muted>
        {user.display_name || 'No display name'} · {user.role} · {user.status} · plan {user.plan}
        {user.plan_expires_at && ` until ${new Date(user.plan_expires_at).toLocaleDateString()}`}
      </Muted>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            action.mutate({
              run: () => api.put(`/admin/users/${user.id}/plan`, { plan: user.plan === 'pro' ? 'default' : 'pro' }),
              done: 'Plan changed',
            })
          }
        >
          {user.plan === 'pro' ? 'Set Default' : 'Set Pro'}
        </Button>
        {!self && user.status === 'active' && (
          <Button size="sm" variant="outline" onClick={() => action.mutate({ run: () => api.post(`/admin/users/${user.id}/block`), done: 'Account blocked' })}>
            Block
          </Button>
        )}
        {user.status === 'blocked' && role === 'admin' && (
          <Button size="sm" variant="outline" onClick={() => action.mutate({ run: () => api.post(`/admin/users/${user.id}/unblock`), done: 'Account unblocked' })}>
            Unblock
          </Button>
        )}
        {!self && role === 'admin' && (
          <Button
            size="sm"
            variant="destructive"
            onClick={() => {
              if (window.confirm(`Delete the data of ${user.email}?`)) {
                removal.mutate({ run: () => api.delete(`/admin/users/${user.id}`), done: 'Account data deleted' }, { onSuccess: onClose })
              }
            }}
          >
            Delete
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>

      <h3 className="font-semibold">Subscription</h3>
      <QueryState loading={billing.isLoading} error={billing.error} />
      {billing.data && (
        <Muted>
          {billing.data.plan} · {billing.data.status}
          {billing.data.auto_renew && ` · renews ${new Date(billing.data.period_end).toLocaleDateString()}`}
        </Muted>
      )}
      <form onSubmit={grant} className="flex items-center gap-2">
        <Input className="w-24" type="number" min={1} required aria-label="Days" value={days} onChange={(e) => setDays(e.target.value)} />
        <Button size="sm" type="submit" variant="outline">
          Grant premium for these days
        </Button>
      </form>

      <h3 className="font-semibold">Transactions</h3>
      <QueryState loading={transactions.isLoading} error={transactions.error} />
      {transactions.data && (
        <Table
          empty="No transactions."
          head={['Date', 'Type', 'Amount', 'Status', '']}
          rows={transactions.data.items.map((t) => [
            dateTime(t.created_at),
            t.kind,
            t.refunded_cents ? `${money(t.amount_cents, t.currency)} (refunded ${money(t.refunded_cents, t.currency)})` : money(t.amount_cents, t.currency),
            t.status,
            t.kind === 'charge' && t.status === 'succeeded' && t.amount_cents > (t.refunded_cents ?? 0) ? (
              <RefundForm
                // the amount starts from what is left after every refund
                key={`${t.id}-${t.refunded_cents ?? 0}`}
                left={t.amount_cents - (t.refunded_cents ?? 0)}
                currency={t.currency}
                disabled={action.isPending}
                onRefund={(cents) =>
                  action.mutate({ run: () => api.post(`/billing/manage/transactions/${t.id}/refund`, { amount_cents: cents }), done: 'Refunded' })
                }
              />
            ) : null,
          ])}
        />
      )}

      <h3 className="font-semibold">Activity</h3>
      <QueryState loading={activity.isLoading} error={activity.error} />
      {activity.data && (
        <Table
          empty="No recorded activity."
          head={['Date', 'Action', 'By', 'Details']}
          rows={activity.data.items.map((a) => [
            dateTime(a.created_at),
            a.action.replaceAll('_', ' '),
            a.actor_id === user.id ? 'this account' : 'staff',
            a.meta ? JSON.stringify(a.meta) : '',
          ])}
        />
      )}
    </Panel>
  )
}

export function UsersSection() {
  const [filters, setFilters] = useState({ search: '', role: '', status: '' })
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState<string>()
  const users = useQuery({
    queryKey: ['admin-users', filters, offset],
    queryFn: () => api.get<List<Profile>>(`/admin/users${query({ ...filters, limit: PAGE, offset })}`),
  })
  const user = users.data?.items.find((u) => u.id === selected)
  const isAdmin = useAuthStore((s) => s.user?.role) === 'admin'

  const set = (key: keyof typeof filters) => (e: { target: { value: string } }) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }))
    setOffset(0)
  }

  return (
    <>
      <Panel title="Users">
        <div className="grid gap-2 md:grid-cols-3">
          <Input placeholder="Search by e-mail or name" value={filters.search} onChange={set('search')} />
          <Select aria-label="Role" value={filters.role} onChange={set('role')}>
            <option value="">All roles</option>
            <option value="user">Users</option>
            <option value="manager">Managers</option>
            <option value="admin">Administrators</option>
          </Select>
          <Select aria-label="Status" value={filters.status} onChange={set('status')}>
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </Select>
        </div>
        <QueryState loading={users.isLoading} error={users.error} />
        {users.data && (
          <>
            <Table
              empty="Nobody matches."
              head={['E-mail', 'Role', 'Plan', 'Status', '']}
              rows={users.data.items.map((u) => [
                u.email || u.id,
                u.role,
                u.plan,
                u.status,
                <Button key="open" size="sm" variant="outline" onClick={() => setSelected(u.id)}>
                  Open
                </Button>,
              ])}
            />
            <Pager offset={offset} size={PAGE} total={users.data.total} onChange={setOffset} />
          </>
        )}
      </Panel>
      {user && <UserDetails key={user.id} user={user} onClose={() => setSelected(undefined)} />}
      {isAdmin && <NewManager />}
    </>
  )
}
