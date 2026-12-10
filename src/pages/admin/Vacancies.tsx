import { useState, type SyntheticEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Panel, QueryState, Select } from '@/components/common'
import { Field, Pager, Table, Textarea } from '@/pages/admin/shared'
import { dateTime, useAdminAction } from '@/pages/admin/utils'
import { api, query } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import type { List } from '@/types'
import type { CatalogVacancy, SourceStats, VacancyChange } from '@/types/admin'

const PAGE = 20
// The opened vacancy is not refreshed: the editor closes after every change, and a deleted one is gone.
const KEYS = ['admin-vacancies', 'admin-source-stats']

const text = (value: unknown) => (typeof value === 'string' ? value : '')

export function SourceStatsPanel({ refetchInterval }: Readonly<{ refetchInterval?: number }>) {
  const stats = useQuery({
    queryKey: ['admin-source-stats'],
    queryFn: () => api.get<{ items: SourceStats[] }>('/catalog/stats'),
    refetchInterval,
  })
  return (
    <Panel title="Vacancies by source">
      <QueryState loading={stats.isLoading} error={stats.error} />
      {stats.data && (
        <Table
          empty="The catalog is empty."
          head={['Source', 'Total', 'Active', 'Archived', 'Added in 7 days']}
          rows={(stats.data.items ?? []).map((s) => [s.source, s.total, s.active, s.archived, s.added_last_7_days])}
        />
      )}
    </Panel>
  )
}

const toForm = (v: CatalogVacancy) => ({
  title: v.title,
  company: v.company,
  location: v.location,
  salary: v.salary,
  category: v.category,
  skills: v.skills.join(', '),
  status: v.status as string,
  description: v.description ?? '',
})

function Editor({ vacancy, onClose }: Readonly<{ vacancy: CatalogVacancy; onClose: () => void }>) {
  const [form, setForm] = useState(() => toForm(vacancy))
  const action = useAdminAction(...KEYS)
  const history = useQuery({
    queryKey: ['admin-history', vacancy.id],
    gcTime: 0,
    queryFn: () => api.get<{ items: VacancyChange[] }>(`/catalog/vacancies/${vacancy.id}/history`),
  })
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    // Only the changed fields are sent: an edited vacancy is no longer overwritten by the scraper.
    const before = toForm(vacancy)
    const changed: Record<string, unknown> = {}
    for (const key of Object.keys(form) as (keyof typeof form)[]) {
      if (form[key] === before[key]) continue
      changed[key] = key === 'skills' ? form.skills.split(',').map((s) => s.trim()).filter(Boolean) : form[key]
    }
    if (Object.keys(changed).length === 0) return onClose()
    action.mutate({ run: () => api.patch(`/catalog/vacancies/${vacancy.id}`, changed), done: 'Vacancy saved' }, { onSuccess: onClose })
  }

  return (
    <Panel title={`Edit: ${vacancy.title}`}>
      <a className="text-sm underline" href={vacancy.link} target="_blank" rel="noopener noreferrer">
        Open original
      </a>
      <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
        <Field label="Title">
          <Input required value={form.title} onChange={set('title')} />
        </Field>
        <Field label="Company">
          <Input value={form.company} onChange={set('company')} />
        </Field>
        <Field label="Location">
          <Input value={form.location} onChange={set('location')} />
        </Field>
        <Field label="Salary">
          <Input value={form.salary} onChange={set('salary')} />
        </Field>
        <Field label="Category">
          <Input value={form.category} onChange={set('category')} />
        </Field>
        <Field label="Tags, comma separated">
          <Input value={form.skills} onChange={set('skills')} />
        </Field>
        <Field label="Status">
          <Select value={form.status} onChange={set('status')}>
            <option value="active">Active</option>
            <option value="hidden">Hidden</option>
            <option value="archived">Archived</option>
          </Select>
        </Field>
        <div className="md:col-span-2">
          <Field label="Description">
            <Textarea rows={8} value={form.description} onChange={set('description')} />
          </Field>
        </div>
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit">Save changes</Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              if (window.confirm('Delete this vacancy for good?')) {
                action.mutate({ run: () => api.delete(`/catalog/vacancies/${vacancy.id}`), done: 'Vacancy deleted' }, { onSuccess: onClose })
              }
            }}
          >
            Delete
          </Button>
        </div>
      </form>
      <h3 className="font-semibold">Change history</h3>
      <QueryState loading={history.isLoading} error={history.error} />
      {history.data && (
        <Table
          empty="No changes yet."
          head={['Date', 'Changed by', 'Previous title', 'Previous salary']}
          rows={(history.data.items ?? []).map((c) => [
            dateTime(c.changed_at),
            c.actor === 'scraper' ? 'scraper' : 'staff',
            text(c.previous.title),
            text(c.previous.salary),
          ])}
        />
      )}
    </Panel>
  )
}

const EMPTY_VACANCY = { title: '', company: '', location: '', salary: '', link: '', category: '', description: '' }

function CreateForm({ onDone }: Readonly<{ onDone: () => void }>) {
  const [form, setForm] = useState(EMPTY_VACANCY)
  const action = useAdminAction(...KEYS)
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    action.mutate({ run: () => api.post('/catalog/vacancies', form), done: 'Vacancy added' }, { onSuccess: onDone })
  }
  return (
    <Panel title="Add a vacancy by hand">
      <form onSubmit={submit} className="grid gap-2 md:grid-cols-2">
        <Input required placeholder="Title" value={form.title} onChange={set('title')} />
        <Input required type="url" placeholder="Link to the original" value={form.link} onChange={set('link')} />
        <Input placeholder="Company" value={form.company} onChange={set('company')} />
        <Input placeholder="Location" value={form.location} onChange={set('location')} />
        <Input placeholder="Salary, e.g. $2000–3000" value={form.salary} onChange={set('salary')} />
        <Input placeholder="Category" value={form.category} onChange={set('category')} />
        <div className="md:col-span-2">
          <Textarea placeholder="Description" value={form.description} onChange={set('description')} />
        </div>
        <Button type="submit">Add vacancy</Button>
      </form>
    </Panel>
  )
}

function ArchivePanel() {
  const [days, setDays] = useState('30')
  const action = useAdminAction(...KEYS)
  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    if (window.confirm(`Archive vacancies not seen for ${days} days?`)) {
      action.mutate({ run: () => api.post('/catalog/archive', { older_than_days: Number(days) }), done: 'Stale vacancies archived' })
    }
  }
  return (
    <Panel title="Archive stale vacancies">
      <form onSubmit={submit} className="flex items-center gap-2">
        <Input className="w-24" type="number" min={1} required aria-label="Older than, days" value={days} onChange={(e) => setDays(e.target.value)} />
        <Button type="submit" variant="outline">
          Archive those not seen for these days
        </Button>
      </form>
    </Panel>
  )
}

export function VacanciesSection() {
  const role = useAuthStore((s) => s.user?.role)
  const [filters, setFilters] = useState({ query: '', status: 'active' })
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState<number>()
  const [adding, setAdding] = useState(false)
  const list = useQuery({
    queryKey: ['admin-vacancies', filters, offset],
    queryFn: () => api.get<List<CatalogVacancy>>(`/catalog/vacancies${query({ ...filters, limit: PAGE, offset })}`),
  })
  const current = useQuery({
    queryKey: ['admin-vacancy', selected],
    gcTime: 0,
    enabled: selected !== undefined,
    queryFn: () => api.get<CatalogVacancy>(`/catalog/vacancies/${selected}`),
  })

  const set = (key: keyof typeof filters) => (e: { target: { value: string } }) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }))
    setOffset(0)
  }

  return (
    <>
      <SourceStatsPanel />
      <Panel title="Moderation">
        <div className="grid gap-2 md:grid-cols-[1fr_180px_auto]">
          <Input placeholder="Search by keywords" value={filters.query} onChange={set('query')} />
          <Select aria-label="Status" value={filters.status} onChange={set('status')}>
            <option value="active">Active</option>
            <option value="hidden">Hidden</option>
            <option value="archived">Archived</option>
          </Select>
          <Button variant="outline" onClick={() => setAdding((a) => !a)}>
            {adding ? 'Close form' : 'Add vacancy'}
          </Button>
        </div>
        <QueryState loading={list.isLoading} error={list.error} />
        {list.data && (
          <>
            <Muted>{list.data.total} vacancies</Muted>
            <Table
              empty="Nothing matches."
              head={['Title', 'Company', 'Salary', 'Source', '']}
              rows={list.data.items.map((v) => [
                v.title,
                v.company,
                v.salary || '—',
                v.source,
                <Button key="edit" size="sm" variant="outline" onClick={() => setSelected(v.id)}>
                  Edit
                </Button>,
              ])}
            />
            <Pager offset={offset} size={PAGE} total={list.data.total} onChange={setOffset} />
          </>
        )}
      </Panel>
      {adding && <CreateForm onDone={() => setAdding(false)} />}
      {selected !== undefined && <QueryState loading={current.isLoading} error={current.error} />}
      {selected !== undefined && current.data && <Editor key={current.data.id} vacancy={current.data} onClose={() => setSelected(undefined)} />}
      {role === 'admin' && <ArchivePanel />}
    </>
  )
}
