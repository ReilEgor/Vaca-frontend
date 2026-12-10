import { useState, type SyntheticEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Panel, QueryState, Select } from '@/components/common'
import { Pager, Table, Textarea } from '@/pages/admin/shared'
import { dateTime, useAdminAction } from '@/pages/admin/utils'
import { api, query } from '@/lib/api'
import type { List } from '@/types'
import type { LogEntry } from '@/types/admin'

const PAGE = 20
const TEMPLATES = [
  ['vacancy_digest', 'New vacancies'],
  ['message', 'Billing and announcements'],
]

function Broadcast() {
  const [form, setForm] = useState({ plan: '', title: '', body: '' })
  const action = useAdminAction('admin-log', 'admin-delivery')
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    const audience = form.plan ? `users on the ${form.plan} plan` : 'all users'
    if (!window.confirm(`Send this message to ${audience} with Telegram connected?`)) return
    action.mutate({
      run: async () => {
        const result = await api.post<{ queued: number }>('/notifications/admin/broadcast', form)
        toast.success(`Queued for ${result.queued} users`)
        setForm({ plan: '', title: '', body: '' })
      },
    })
  }
  return (
    <Panel title="Mass mailing">
      <form onSubmit={submit} className="space-y-2">
        <Select aria-label="Segment" value={form.plan} onChange={set('plan')}>
          <option value="">All users</option>
          <option value="default">Default plan</option>
          <option value="pro">Pro plan</option>
        </Select>
        <Input required placeholder="Title" value={form.title} onChange={set('title')} />
        <Textarea required placeholder="Message" value={form.body} onChange={set('body')} />
        <Button type="submit" disabled={action.isPending}>
          Send
        </Button>
      </form>
    </Panel>
  )
}

function TemplateEditor({ name, saved }: Readonly<{ name: string; saved: string }>) {
  const [body, setBody] = useState(saved)
  const action = useAdminAction('admin-template')
  return (
    <>
      <Textarea aria-label="Template" rows={7} value={body} onChange={(e) => setBody(e.target.value)} />
      <Muted>
        {'{{.Name}}'} is the user, {'{{range .Items}}…{{end}}'} repeats .Title, .Body and .Link.
      </Muted>
      <Button
        disabled={body === saved || action.isPending}
        onClick={() => action.mutate({ run: () => api.put(`/notifications/admin/templates/${name}`, { body }), done: 'Template saved' })}
      >
        Save template
      </Button>
    </>
  )
}

function Templates() {
  const [name, setName] = useState(TEMPLATES[0][0])
  const template = useQuery({
    queryKey: ['admin-template', name],
    queryFn: () => api.get<{ body: string }>(`/notifications/admin/templates/${name}`),
  })
  return (
    <Panel title="Message templates">
      <Select aria-label="Template name" value={name} onChange={(e) => setName(e.target.value)}>
        {TEMPLATES.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <QueryState loading={template.isLoading} error={template.error} />
      {template.data && <TemplateEditor key={name + template.data.body} name={name} saved={template.data.body} />}
    </Panel>
  )
}

export function NotificationsSection() {
  const [status, setStatus] = useState('')
  const [offset, setOffset] = useState(0)
  const action = useAdminAction('admin-log', 'admin-delivery')
  const stats = useQuery({
    queryKey: ['admin-delivery'],
    queryFn: () => api.get<{ pending: number; sent: number; failed: number }>('/notifications/admin/stats'),
  })
  const log = useQuery({
    queryKey: ['admin-log', status, offset],
    queryFn: () => api.get<List<LogEntry>>(`/notifications/admin/log${query({ status, limit: PAGE, offset })}`),
  })

  return (
    <>
      <Panel title="Delivery statistics">
        <QueryState loading={stats.isLoading} error={stats.error} />
        {stats.data && (
          <Muted>
            Sent {stats.data.sent} · pending {stats.data.pending} · failed {stats.data.failed}
          </Muted>
        )}
      </Panel>
      <Panel title="Delivery journal">
        <Select
          aria-label="Delivery status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setOffset(0)
          }}
        >
          <option value="">All messages</option>
          <option value="pending">Pending</option>
          <option value="sent">Sent</option>
          <option value="failed">Failed</option>
        </Select>
        <QueryState loading={log.isLoading} error={log.error} />
        {log.data && (
          <>
            <Table
              empty="No messages."
              head={['Created', 'Title', 'Type', 'Status', 'Attempts', 'Error', '']}
              rows={(log.data.items ?? []).map((n) => [
                dateTime(n.created_at),
                n.title,
                n.type.replaceAll('_', ' '),
                n.status,
                n.attempts,
                n.last_error ?? '—',
                n.status === 'failed' ? (
                  <Button size="sm" variant="outline" onClick={() => action.mutate({ run: () => api.post(`/notifications/admin/${n.id}/resend`), done: 'Queued again' })}>
                    Resend
                  </Button>
                ) : null,
              ])}
            />
            <Pager offset={offset} size={PAGE} total={log.data.total} onChange={setOffset} />
          </>
        )}
      </Panel>
      <Broadcast />
      <Templates />
    </>
  )
}
