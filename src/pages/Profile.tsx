import { useState, type SyntheticEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, Route, Routes } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Page, Panel, QueryState, Select, SideNavLayout } from '@/components/common'
import { CardForm } from '@/pages/Pricing'
import { EditMethod } from '@/components/payment-method'
import { goToCheckout, useCheckoutReturn, useProvider } from '@/lib/checkout'
import { api } from '@/lib/api'
import { changePassword, logout } from '@/lib/auth'
import { queryClient } from '@/lib/query-client'
import type {
  Billing,
  List,
  Notification,
  NotificationSettings,
  PaymentMethod,
  Profile,
  Subscription,
  Transaction,
  VacancyRef,
} from '@/types'

// useAction runs a change, refreshes the affected queries and reports errors.
function useAction(...keys: string[]) {
  return useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () => Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] }))),
    onError: (error: Error) => toast.error(error.message),
  })
}

function SettingsForm({ profile }: Readonly<{ profile: Profile }>) {
  const [form, setForm] = useState({
    display_name: profile.display_name,
    stack: profile.tech_stack.join(', '),
    experience: profile.experience,
    location: profile.location,
    expected_salary: String(profile.expected_salary || ''),
    work_format: profile.work_format ?? '',
  })
  const action = useAction('profile')
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))
  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    action.mutate(async () => {
      await api.patch('/users/me', {
        display_name: form.display_name,
        tech_stack: form.stack.split(','),
        experience: form.experience,
        location: form.location,
        expected_salary: Number(form.expected_salary) || 0,
        work_format: form.work_format,
      })
      toast.success('Profile saved')
    })
  }
  return (
    <form onSubmit={submit} className="space-y-2">
      <Input aria-label="Display name" placeholder="Display name" value={form.display_name} onChange={set('display_name')} />
      <Input placeholder="Tech stack, comma separated" value={form.stack} onChange={set('stack')} />
      <Select aria-label="Experience" value={form.experience.toLowerCase()} onChange={set('experience')}>
        <option value="">Experience: not set</option>
        {['junior', 'middle', 'senior', 'lead'].map((level) => (
          <option key={level} value={level}>
            {level[0].toUpperCase() + level.slice(1)}
          </option>
        ))}
      </Select>
      <Input placeholder="Location" value={form.location} onChange={set('location')} />
      <Select aria-label="Work format" value={form.work_format} onChange={set('work_format')}>
        <option value="">Work format: any</option>
        <option value="remote">Remote</option>
        <option value="hybrid">Hybrid</option>
        <option value="office">Office</option>
      </Select>
      <Input type="number" min={0} placeholder="Expected salary, USD" value={form.expected_salary} onChange={set('expected_salary')} />
      <Button type="submit">Save</Button>
    </form>
  )
}

function Account() {
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api.get<Profile>('/users/me') })
  const [code, setCode] = useState<{ code: string; expires_at: string }>()
  const action = useAction('profile')
  const bot = useQuery({
    queryKey: ['telegram-bot'],
    queryFn: () => api.get<{ username: string }>('/notifications/bot'),
    enabled: !!code,
  })
  const botName = bot.data?.username
  const p = profile.data
  if (!p) return <QueryState loading={profile.isLoading} error={profile.error} />

  return (
    <>
      <Panel title="Profile Settings">
        <Muted>
          {p.email} · ID {p.id}
        </Muted>
        <SettingsForm profile={p} />
      </Panel>
      <Panel title="Plan">
        <Muted>
          Current plan: {p.plan}
          {p.plan_expires_at && ` until ${new Date(p.plan_expires_at).toLocaleDateString()}`}
        </Muted>
        <Button asChild>
          <Link to="/pricing">{p.plan === 'pro' ? 'Manage plan' : 'Upgrade to Pro'}</Link>
        </Button>
      </Panel>
      <Panel title="Telegram">
        {p.telegram_linked ? (
          <Button variant="outline" onClick={() => action.mutate(() => api.delete('/users/me/telegram'))}>
            Disconnect Telegram
          </Button>
        ) : (
          <>
            <Button
              onClick={() =>
                action.mutate(async () => setCode(await api.post<{ code: string; expires_at: string }>('/users/me/telegram/code')))
              }
            >
              Connect Telegram
            </Button>
            {code && botName && (
              <Button asChild variant="outline">
                <a href={`https://t.me/${botName}?start=${code.code}`} target="_blank" rel="noreferrer">
                  Open @{botName} in Telegram
                </a>
              </Button>
            )}
            {code && (
              <p className="text-sm">
                {botName ? 'Press Start there, or send' : 'Send'} <code className="font-bold">/start {code.code}</code> to{' '}
                {botName ? `@${botName}` : 'the bot'} before {new Date(code.expires_at).toLocaleTimeString()}, then reload this
                page.
              </p>
            )}
          </>
        )}
      </Panel>
      <Panel title="Security">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => changePassword()}>
            Change Password
          </Button>
          <Button variant="outline" onClick={() => logout()}>
            Log Out
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              if (window.confirm('Delete your account data? This cannot be undone.')) {
                action.mutate(async () => {
                  await api.delete('/users/me')
                  await logout()
                })
              }
            }}
          >
            Delete account data
          </Button>
        </div>
      </Panel>
    </>
  )
}

function SettingsPanel({ settings }: Readonly<{ settings: NotificationSettings }>) {
  const [form, setForm] = useState(settings)
  const action = useAction('settings')
  const toggle = (type: string) =>
    setForm((f) => ({ ...f, types: f.types.includes(type) ? f.types.filter((t) => t !== type) : [...f.types, type] }))
  return (
    <Panel title="Delivery">
      <Select
        aria-label="Frequency"
        value={form.frequency}
        onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value as NotificationSettings['frequency'] }))}
      >
        <option value="instant">Instantly</option>
        <option value="hourly">Hourly</option>
        <option value="daily">Daily</option>
      </Select>
      {[
        ['new_vacancy', 'New vacancies'],
        ['billing', 'Billing'],
        ['system', 'Announcements'],
      ].map(([type, label]) => (
        <label key={type} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.types.includes(type)} onChange={() => toggle(type)} />
          {label}
        </label>
      ))}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.muted} onChange={(e) => setForm((f) => ({ ...f, muted: e.target.checked }))} />
        <span>Pause all notifications</span>
      </label>
      <Button onClick={() => action.mutate(() => api.put('/users/me/notification-settings', form))}>Save</Button>
    </Panel>
  )
}

function Notifications() {
  const settings = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get<NotificationSettings>('/users/me/notification-settings'),
  })
  const subs = useQuery({ queryKey: ['subscriptions'], queryFn: () => api.get<List<Subscription>>('/users/me/subscriptions') })
  const history = useQuery({ queryKey: ['notifications'], queryFn: () => api.get<List<Notification>>('/notifications') })
  const [form, setForm] = useState({ keyword: '', location: '', min_salary: '' })
  const action = useAction('subscriptions')
  const add = (event: SyntheticEvent) => {
    event.preventDefault()
    action.mutate(async () => {
      await api.post('/users/me/subscriptions', { ...form, min_salary: Number(form.min_salary) || 0 })
      setForm({ keyword: '', location: '', min_salary: '' })
    })
  }

  return (
    <>
      <Panel title="Filter triggers">
        <form onSubmit={add} className="grid gap-2 md:grid-cols-4">
          <Input required placeholder="Keywords" value={form.keyword} onChange={(e) => setForm((f) => ({ ...f, keyword: e.target.value }))} />
          <Input placeholder="Location" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} />
          <Input type="number" min={0} placeholder="Min salary, USD" value={form.min_salary} onChange={(e) => setForm((f) => ({ ...f, min_salary: e.target.value }))} />
          <Button type="submit">Subscribe</Button>
        </form>
        {subs.data?.items.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-2 text-sm">
            <span className={s.is_active ? '' : 'text-muted-foreground line-through'}>
              {[s.keyword, s.location, s.min_salary ? `from $${s.min_salary}` : ''].filter(Boolean).join(' · ')}
            </span>
            <span className="flex gap-1">
              <Button size="sm" variant="outline" onClick={() => action.mutate(() => api.patch(`/users/me/subscriptions/${s.id}`, { is_active: !s.is_active }))}>
                {s.is_active ? 'Pause' : 'Resume'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => action.mutate(() => api.delete(`/users/me/subscriptions/${s.id}`))}>
                Unsubscribe
              </Button>
            </span>
          </div>
        ))}
      </Panel>
      {settings.data && <SettingsPanel settings={settings.data} />}
      <Panel title="Notification history">
        <QueryState loading={history.isLoading} error={history.error} />
        {history.data?.items.length === 0 && <Muted>No notifications yet.</Muted>}
        {history.data?.items.map((n) => (
          <p key={n.id} className="text-sm">
            {new Date(n.created_at).toLocaleString()} — {n.title} <span className="text-muted-foreground">({n.status})</span>
          </p>
        ))}
      </Panel>
    </>
  )
}

function Library({ kind, title }: Readonly<{ kind: 'saved' | 'history'; title: string }>) {
  const list = useQuery({ queryKey: [kind], queryFn: () => api.get<List<VacancyRef>>(`/users/me/${kind}?limit=100`) })
  const action = useAction(kind)
  return (
    <Panel title={title}>
      <QueryState loading={list.isLoading} error={list.error} />
      {list.data?.items.length === 0 && <Muted>Nothing here yet.</Muted>}
      {list.data?.items.map((v) => (
        <div key={v.vacancy_id} className="flex items-center justify-between gap-2 text-sm">
          <Link className="underline" to={`/vacancies/${v.vacancy_id}`}>
            {v.title} {v.company && `— ${v.company}`}
          </Link>
          {kind === 'saved' && (
            <Button size="sm" variant="ghost" onClick={() => action.mutate(() => api.delete(`/users/me/saved/${v.vacancy_id}`))}>
              Remove
            </Button>
          )}
        </div>
      ))}
    </Panel>
  )
}

function Payments() {
  const billing = useQuery({ queryKey: ['billing'], queryFn: () => api.get<Billing>('/billing/subscription') })
  const methods = useQuery({ queryKey: ['methods'], queryFn: () => api.get<{ items: PaymentMethod[] }>('/billing/payment-methods') })
  const transactions = useQuery({ queryKey: ['transactions'], queryFn: () => api.get<List<Transaction>>('/billing/transactions') })
  const action = useAction('billing', 'methods', 'profile')
  const provider = useProvider(true)
  const returned = useCheckoutReturn()
  const [editing, setEditing] = useState<number>()
  const b = billing.data

  return (
    <>
      {returned && <Panel title="Payment">{returned}</Panel>}
      <Panel title="Subscription">
        <QueryState loading={billing.isLoading} error={billing.error} />
        {b && (
          <Muted>
            {b.plan} · {b.status}
            {b.plan !== 'default' && ` · ${b.auto_renew ? 'renews' : 'ends'} ${new Date(b.period_end).toLocaleDateString()}`}
          </Muted>
        )}
        {b?.auto_renew && (
          <Button variant="outline" onClick={() => action.mutate(() => api.delete('/billing/subscription'))}>
            Cancel auto-renewal
          </Button>
        )}
      </Panel>
      <Panel title="Payment methods">
        {methods.data?.items.map((m) => editing === m.id ? (
          <EditMethod key={m.id} method={m} onClose={() => setEditing(undefined)} />
        ) : (
          <div key={m.id} className="flex items-center justify-between text-sm">
            <span>
              {m.label && <strong>{m.label} · </strong>}
              {m.brand} •••• {m.last4} {m.exp_month > 0 && `(${m.exp_month}/${m.exp_year})`} {m.is_default && '· default'}
            </span>
            <span className="flex gap-1">
              {!m.is_default && (
                <Button size="sm" variant="outline" onClick={() => action.mutate(() => api.put(`/billing/payment-methods/${m.id}/default`))}>
                  Make default
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setEditing(m.id)}>
                Edit
              </Button>
              <Button size="sm" variant="ghost" onClick={() => action.mutate(() => api.delete(`/billing/payment-methods/${m.id}`))}>
                Delete
              </Button>
            </span>
          </div>
        ))}
        {provider.data === 'liqpay' && (
          <>
            <Muted>The card is entered on the LiqPay page. $1 is blocked to check it and released at once.</Muted>
            <Button onClick={() => action.mutate(() => goToCheckout({}))}>Add card with LiqPay</Button>
          </>
        )}
        {provider.data === 'sandbox' && <CardForm onAdded={() => toast.success('Card added')} />}
      </Panel>
      <Panel title="Transactions">
        {transactions.data?.items.length === 0 && <Muted>No transactions.</Muted>}
        {transactions.data?.items.map((t) => (
          <div key={t.id} className="flex items-center justify-between text-sm">
            <span>
              {new Date(t.created_at).toLocaleDateString()} · {t.kind} · {(t.amount_cents / 100).toFixed(2)} {t.currency} · {t.status}
              {!!t.refunded_cents && ` · refunded ${(t.refunded_cents / 100).toFixed(2)} ${t.currency}`}
            </span>
            {t.status === 'succeeded' && (
              <Button size="sm" variant="outline" onClick={() => action.mutate(() => api.download(`/billing/transactions/${t.id}/receipt`, `receipt-${t.id}.txt`))}>
                Receipt
              </Button>
            )}
          </div>
        ))}
      </Panel>
    </>
  )
}

const SECTIONS = [
  ['', 'Profile'],
  ['notifications', 'Notifications'],
  ['saved', 'Saved Jobs'],
  ['history', 'View History'],
  ['billing', 'Subscription'],
]

export function ProfilePage() {
  return (
    <Page title="My account">
      <SideNavLayout links={SECTIONS.map(([path, label]) => ({ to: path ? `/profile/${path}` : '/profile', label, end: true }))}>
        <Routes>
          <Route index element={<Account />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="saved" element={<Library kind="saved" title="Saved Jobs" />} />
          <Route path="history" element={<Library kind="history" title="View History" />} />
          <Route path="billing" element={<Payments />} />
        </Routes>
      </SideNavLayout>
    </Page>
  )
}
