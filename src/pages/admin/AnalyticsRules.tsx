import { useState, type SyntheticEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Panel, QueryState } from '@/components/common'
import { Field } from '@/pages/admin/shared'
import { dateTime, useAdminAction } from '@/pages/admin/utils'
import { api } from '@/lib/api'
import type { AnalyticsRules, SourceStats } from '@/types/admin'

const KEYS = ['admin-rules', 'analytics', 'admin-report']

const NUMBERS = [
  { key: 'min_sample', label: 'Salaries needed to show a median', min: 1, max: 100 },
  { key: 'salary_floor_usd', label: 'Ignore salaries below, USD', min: 0, max: 1_000_000 },
  { key: 'salary_ceiling_usd', label: 'Ignore salaries above, USD', min: 1, max: 1_000_000 },
  { key: 'refresh_minutes', label: 'Recalculate every, minutes', min: 1, max: 1440 },
] as const

function RulesForm({ rules, sources }: Readonly<{ rules: AnalyticsRules; sources: string[] }>) {
  const [form, setForm] = useState(rules)
  const action = useAdminAction(...KEYS)
  const toggle = (source: string) =>
    setForm((f) => ({
      ...f,
      excluded_sources: f.excluded_sources.includes(source)
        ? f.excluded_sources.filter((s) => s !== source)
        : [...f.excluded_sources, source],
    }))
  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    action.mutate({ run: () => api.put('/analytics/rules', form), done: 'Rules saved and statistics recalculated' })
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        {NUMBERS.map((n) => (
          <Field key={n.key} label={n.label}>
            <Input
              type="number"
              required
              min={n.min}
              max={n.max}
              value={form[n.key]}
              onChange={(e) => setForm((f) => ({ ...f, [n.key]: Number(e.target.value) }))}
            />
          </Field>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={form.include_archived}
          onChange={(e) => setForm((f) => ({ ...f, include_archived: e.target.checked }))}
        />
        <span>Count archived vacancies</span>
      </label>
      <fieldset className="space-y-2 text-sm">
        <legend className="font-medium">Leave these sources out of the statistics</legend>
        {[...new Set([...sources, ...form.excluded_sources])].map((source) => (
          <label key={source} className="flex items-center gap-2">
            <input type="checkbox" checked={form.excluded_sources.includes(source)} onChange={() => toggle(source)} />
            {source}
          </label>
        ))}
      </fieldset>
      <Button type="submit" disabled={action.isPending}>
        Save rules
      </Button>
    </form>
  )
}

export function AnalyticsRulesSection() {
  const rules = useQuery({ queryKey: ['admin-rules'], queryFn: () => api.get<AnalyticsRules>('/analytics/rules') })
  const stats = useQuery({ queryKey: ['admin-source-stats'], queryFn: () => api.get<{ items: SourceStats[] }>('/catalog/stats') })
  const action = useAdminAction(...KEYS)
  const data = rules.data

  return (
    <>
      <Panel title="Aggregation rules">
        <QueryState loading={rules.isLoading} error={rules.error} />
        {data && (
          // The key resets the form when the stored rules change, but not on every recalculation.
          <RulesForm
            key={JSON.stringify({ ...data, refreshed_at: undefined })}
            rules={data}
            sources={(stats.data?.items ?? []).map((s) => s.source)}
          />
        )}
      </Panel>
      {data && (
        <Panel title="Recalculation">
          <Muted>Last recalculated {dateTime(data.refreshed_at)}.</Muted>
          <Button
            variant="outline"
            disabled={action.isPending}
            onClick={() => action.mutate({ run: () => api.post('/analytics/refresh'), done: 'Statistics recalculated' })}
          >
            Recalculate now
          </Button>
        </Panel>
      )}
    </>
  )
}
