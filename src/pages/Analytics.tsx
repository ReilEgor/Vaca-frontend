import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Page, Panel, QueryState, Select } from '@/components/common'
import { api, query } from '@/lib/api'
import type { Group, TrendPoint } from '@/types'

const EMPTY = { skill: '', experience: '', location: '', months: '6' }

// Bars is a single-series horizontal bar chart: one hue, the value printed next to each bar.
function Bars({ rows, unit }: { rows: { label: string; value: number; note?: string }[]; unit: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7rem_1fr_auto] items-center gap-2 text-sm" title={r.note}>
          <span className="truncate">{r.label}</span>
          <span className="h-3">
            <span className="block h-3 rounded-r bg-blue-600" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="tabular-nums text-muted-foreground">
            {r.value ? `${r.value.toLocaleString('en-US')} ${unit}` : 'no data'}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function AnalyticsPage() {
  const [draft, setDraft] = useState(EMPTY)
  const [filters, setFilters] = useState(EMPTY)
  const set = (key: keyof typeof EMPTY) => (event: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [key]: event.target.value }))

  const result = useQuery({
    queryKey: ['analytics', filters],
    queryFn: async () => {
      const load = <T,>(name: string) => api.get<{ items: T[] }>(`/analytics/${name}${query(filters)}`)
      const [trend, demand, hubs, formats] = await Promise.all([
        load<TrendPoint>('salary-trend'),
        load<Group>('demand'),
        load<Group>('hubs'),
        load<Group>('formats'),
      ])
      return { trend: trend.items ?? [], demand: demand.items ?? [], hubs: hubs.items ?? [], formats: formats.items ?? [] }
    },
  })
  const data = result.data

  const apply = (event: FormEvent) => {
    event.preventDefault()
    setFilters(draft)
  }
  const reset = () => {
    setDraft(EMPTY)
    setFilters(EMPTY)
  }

  return (
    <Page title="IT Market Analytics Dashboard">
      <form onSubmit={apply} className="grid gap-2 md:grid-cols-5">
        <Input placeholder="Tech Stack" value={draft.skill} onChange={set('skill')} />
        <Select aria-label="Experience" value={draft.experience} onChange={set('experience')}>
          <option value="">Any experience</option>
          <option value="junior">Junior</option>
          <option value="middle">Middle</option>
          <option value="senior">Senior</option>
          <option value="lead">Lead</option>
        </Select>
        <Input placeholder="Location (Kyiv, Lviv…)" value={draft.location} onChange={set('location')} />
        <Select aria-label="Time Period" value={draft.months} onChange={set('months')}>
          <option value="1">Last month</option>
          <option value="3">Last 3 months</option>
          <option value="6">Last 6 months</option>
          <option value="12">Last year</option>
        </Select>
        <Button type="submit">Apply Filters</Button>
      </form>

      <QueryState loading={result.isLoading} error={result.error} />
      {data && data.trend.length === 0 && (
        <div className="space-y-2">
          <Muted>Not enough data to build the charts for these filters.</Muted>
          <Button variant="outline" onClick={reset}>
            Reset filters
          </Button>
        </div>
      )}
      {data && data.trend.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Median Salary Trend">
            <Bars unit="USD" rows={data.trend.map((p) => ({ label: p.month, value: p.median_salary_usd, note: `${p.vacancies} vacancies` }))} />
          </Panel>
          <Panel title="Technology & Framework Demand">
            <Bars unit="jobs" rows={data.demand.map((g) => ({ label: g.name, value: g.vacancies }))} />
          </Panel>
          <Panel title="IT Hub Comparison">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th>City</th>
                  <th>Vacancies</th>
                  <th>Median, USD</th>
                </tr>
              </thead>
              <tbody>
                {data.hubs.map((g) => (
                  <tr key={g.name} className="border-t">
                    <td className="py-1">
                      <button
                        type="button"
                        className="underline"
                        onClick={() => {
                          setDraft((d) => ({ ...d, location: g.name }))
                          setFilters((f) => ({ ...f, location: g.name }))
                        }}
                      >
                        {g.name}
                      </button>
                    </td>
                    <td className="tabular-nums">{g.vacancies}</td>
                    <td className="tabular-nums">{g.median_salary_usd || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <Panel title="Median salary by work format">
            <Bars unit="USD" rows={data.formats.map((g) => ({ label: g.name, value: g.median_salary_usd, note: `${g.vacancies} vacancies` }))} />
          </Panel>
        </div>
      )}
    </Page>
  )
}
