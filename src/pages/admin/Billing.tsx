import { useState, type SyntheticEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Panel, QueryState, Select } from '@/components/common'
import { Field, Table, Textarea } from '@/pages/admin/shared'
import { money, useAdminAction } from '@/pages/admin/utils'
import { api } from '@/lib/api'
import type { FinanceStats, FullPlan } from '@/types/admin'

const NEW_PLAN: FullPlan = {
  code: '',
  name: '',
  tier: 'pro',
  price_cents: 0,
  currency: 'USD',
  period_days: 30,
  trial_days: 0,
  features: [],
  active: true,
}

function PlanForm({ plan, isNew, onClose }: Readonly<{ plan: FullPlan; isNew: boolean; onClose: () => void }>) {
  const [form, setForm] = useState({
    ...plan,
    price: (plan.price_cents / 100).toString(),
    featureText: plan.features.join('\n'),
  })
  const action = useAdminAction('admin-plans', 'plans')
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    const body: FullPlan = {
      code: form.code,
      name: form.name,
      tier: form.tier,
      price_cents: Math.round(Number(form.price) * 100),
      currency: form.currency,
      period_days: Number(form.period_days),
      trial_days: Number(form.trial_days),
      features: form.featureText.split('\n').map((f) => f.trim()).filter(Boolean),
      active: form.active,
    }
    action.mutate({ run: () => api.put(`/billing/admin/plans/${encodeURIComponent(body.code)}`, body), done: 'Plan saved' }, { onSuccess: onClose })
  }

  return (
    <Panel title={isNew ? 'New plan' : `Edit plan: ${plan.name}`}>
      <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
        <Field label="Code">
          <Input required disabled={!isNew} pattern="[a-z0-9_\-]+" value={form.code} onChange={set('code')} />
        </Field>
        <Field label="Name">
          <Input required value={form.name} onChange={set('name')} />
        </Field>
        <Field label="Access level">
          <Select value={form.tier} onChange={set('tier')}>
            <option value="default">Default</option>
            <option value="pro">Pro</option>
          </Select>
        </Field>
        <Field label={`Price, ${form.currency}`}>
          <Input required type="number" min={0} step="0.01" value={form.price} onChange={set('price')} />
        </Field>
        <Field label="Period, days">
          <Input required type="number" min={1} value={form.period_days} onChange={set('period_days')} />
        </Field>
        <Field label="Trial, days">
          <Input required type="number" min={0} value={form.trial_days} onChange={set('trial_days')} />
        </Field>
        <div className="md:col-span-2">
          <Field label="Features, one per line">
            <Textarea value={form.featureText} onChange={set('featureText')} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
          <span>Offered to users</span>
        </label>
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit">Save plan</Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Panel>
  )
}

export function BillingSection() {
  const [editing, setEditing] = useState<{ plan: FullPlan; isNew: boolean }>()
  const action = useAdminAction('admin-plans', 'plans')
  const stats = useQuery({ queryKey: ['admin-finance'], queryFn: () => api.get<FinanceStats>('/billing/admin/stats') })
  const plans = useQuery({ queryKey: ['admin-plans'], queryFn: () => api.get<{ items: FullPlan[] }>('/billing/admin/plans') })
  const live = Object.entries(stats.data?.live_subscriptions_by_plan ?? {})
  const liveText = live.map(([plan, n]) => `${plan} ${n}`).join(', ')

  return (
    <>
      <Panel title="Financial statistics">
        <QueryState loading={stats.isLoading} error={stats.error} />
        {stats.data && (
          <Muted>
            Charged {money(stats.data.charged_cents)} · refunded {money(stats.data.refunded_cents)} · failed charges {stats.data.failed_charges}
            {live.length > 0 && ` · live subscriptions: ${liveText}`}
          </Muted>
        )}
      </Panel>
      <Panel title="Plans">
        <QueryState loading={plans.isLoading} error={plans.error} />
        {plans.data && (
          <Table
            empty="No plans."
            head={['Code', 'Name', 'Price', 'Trial', 'Offered', '']}
            rows={plans.data.items.map((p) => [
              p.code,
              p.name,
              money(p.price_cents, p.currency),
              `${p.trial_days} d`,
              p.active ? 'yes' : 'no',
              <span key="actions" className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => setEditing({ plan: p, isNew: false })}>
                  Edit
                </Button>
                {p.active && p.code !== 'default' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (window.confirm(`Stop offering the plan ${p.name}?`)) {
                        action.mutate({ run: () => api.delete(`/billing/admin/plans/${p.code}`), done: 'Plan withdrawn' })
                      }
                    }}
                  >
                    Delete
                  </Button>
                )}
              </span>,
            ])}
          />
        )}
        <Button variant="outline" onClick={() => setEditing({ plan: NEW_PLAN, isNew: true })}>
          New plan
        </Button>
      </Panel>
      {editing && <PlanForm key={editing.plan.code} {...editing} onClose={() => setEditing(undefined)} />}
    </>
  )
}
