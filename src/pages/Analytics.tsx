import { useState, type SyntheticEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bars } from '@/components/Bars'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Page, Panel, QueryState, Select } from '@/components/common'
import { api, query } from '@/lib/api'
import { InsightCards } from '@/pages/analytics/InsightCards'
import { SavedSkills } from '@/pages/analytics/SavedSkills'
import { useAuthStore } from '@/store/auth.store'
import type { Group, Insights, TrendPoint } from '@/types'

const EMPTY = { skill: '', experience: '', location: '', months: '6' }

export function AnalyticsPage() {
  const [draft, setDraft] = useState(EMPTY)
  const [filters, setFilters] = useState(EMPTY)
  const user = useAuthStore((s) => s.user)
  const set = (key: keyof typeof EMPTY) => (event: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [key]: event.target.value }))

  const result = useQuery({
    queryKey: ['analytics', filters],
    queryFn: async () => {
      const load = <T,>(name: string) => api.get<{ items: T[] }>(`/analytics/${name}${query(filters)}`)
      const [insights, trend, demand, hubs, formats] = await Promise.all([
        api.get<Insights>(`/analytics/insights${query(filters)}`),
        load<TrendPoint>('salary-trend'),
        load<Group>('demand'),
        load<Group>('hubs'),
        load<Group>('formats'),
      ])
      return {
        insights: {
          ...insights,
          salary_growth: { ...insights.salary_growth, points: insights.salary_growth.points ?? [] },
          market_leaders: insights.market_leaders ?? [],
          trending: insights.trending ?? [],
        },
        trend: trend.items ?? [],
        demand: demand.items ?? [],
        hubs: hubs.items ?? [],
        formats: formats.items ?? [],
      }
    },
  })
  const data = result.data

  const apply = (event: SyntheticEvent) => {
    event.preventDefault()
    setFilters(draft)
  }
  const reset = () => {
    setDraft(EMPTY)
    setFilters(EMPTY)
  }

  return (
    <Page title="IT Market Analytics Dashboard">
      <form onSubmit={apply} className="grid gap-2 rounded-2xl border bg-card p-2 md:grid-cols-5">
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
      {data?.trend.length === 0 && (
        <div className="space-y-2">
          <Muted>Not enough data to build the charts for these filters.</Muted>
          <Button variant="outline" onClick={reset}>
            Reset filters
          </Button>
        </div>
      )}
      {data && <Muted>Statistics recalculated {new Date(data.insights.updated_at).toLocaleString()}.</Muted>}
      {data && filters.location && data.hubs.length === 1 && (
        <Panel title={`${data.hubs[0].name} in detail`}>
          <p className="text-sm">
            {data.hubs[0].vacancies} vacancies · median salary{' '}
            {data.hubs[0].median_salary_usd ? `$${data.hubs[0].median_salary_usd.toLocaleString('en-US')}` : 'unknown'} (
            {data.hubs[0].vacancies_with_salary} with a salary)
          </p>
          <p className="text-sm">
            <span className="font-bold">Top technologies:</span> {data.demand.slice(0, 5).map((g) => g.name).join(', ') || '—'}
          </p>
          <p className="text-sm">
            <span className="font-bold">Hiring the most:</span>{' '}
            {data.insights.market_leaders.slice(0, 5).map((g) => `${g.name} (${g.vacancies})`).join(', ') || '—'}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setDraft((d) => ({ ...d, location: '' }))
              setFilters((f) => ({ ...f, location: '' }))
            }}
          >
            Show all cities
          </Button>
        </Panel>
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
      {data && data.trend.length > 0 && <InsightCards key={JSON.stringify(filters)} insights={data.insights} />}
      {user && <SavedSkills />}
    </Page>
  )
}
