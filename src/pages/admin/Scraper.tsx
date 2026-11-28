import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Panel, QueryState, Select } from '@/components/common'
import { Table } from '@/pages/admin/shared'
import { dateTime, useAdminAction } from '@/pages/admin/utils'
import { SourceStatsPanel } from '@/pages/admin/Vacancies'
import { api, query } from '@/lib/api'
import type { RunEntry, SourceInfo } from '@/types/admin'

// The journal is refreshed while the page is open, so a started run appears by itself.
const REFRESH_MS = 5000

const seconds = (r: RunEntry) => Math.max(0, Math.round((Date.parse(r.finished_at) - Date.parse(r.started_at)) / 1000))

export function ScraperSection() {
  const [keywords, setKeywords] = useState('')
  const [months, setMonths] = useState('1')
  const action = useAdminAction('admin-runs')
  const runs = useQuery({
    queryKey: ['admin-runs', months],
    queryFn: () => api.get<{ items: RunEntry[] }>(`/catalog/runs${query({ months })}`),
    refetchInterval: REFRESH_MS,
  })

  const sources = useQuery({
    queryKey: ['sources'],
    queryFn: () => api.get<{ items: SourceInfo[] | null }>('/catalog/sources'),
    refetchInterval: REFRESH_MS,
  })

  const start = (event: FormEvent) => {
    event.preventDefault()
    action.mutate({
      run: () => api.post('/catalog/runs', { keywords }),
      done: 'The run is queued. It takes a few minutes and then appears in the journal.',
    })
  }

  return (
    <>
      <Panel title="Collect vacancies from DOU and Djinni">
        <form onSubmit={start} className="flex flex-wrap gap-2">
          <Input
            className="max-w-sm"
            maxLength={100}
            placeholder="Keywords, empty for the newest offers"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
          />
          <Button type="submit" disabled={action.isPending}>
            Start scraping
          </Button>
        </form>
        <Muted>The scraper also runs by itself on its schedule.</Muted>
      </Panel>

      <Panel title="Data sources">
        <QueryState loading={sources.isLoading} error={sources.error} />
        {sources.data && (
          <Table
            empty="No sources yet."
            head={['Source', 'Active vacancies', 'Last run', 'Result']}
            rows={(sources.data.items ?? []).map((s) => [
              s.name,
              s.active_vacancies,
              s.last_run_at ? dateTime(s.last_run_at) : 'never',
              s.last_status ?? '—',
            ])}
          />
        )}
      </Panel>

      <Panel title="Run journal">
        <Select aria-label="Period" value={months} onChange={(e) => setMonths(e.target.value)}>
          <option value="1">Last month</option>
          <option value="3">Last 3 months</option>
          <option value="12">Last year</option>
        </Select>
        <QueryState loading={runs.isLoading} error={runs.error} />
        {runs.data && (
          <Table
            empty="No runs in this period."
            head={['Started', 'Source', 'Keywords', 'Status', 'Found', 'Requests', 'Failed', 'Parse errors', 'Seconds', 'Errors']}
            rows={(runs.data.items ?? []).map((r) => [
              dateTime(r.started_at),
              r.source,
              r.keywords?.join(' ') || 'newest',
              <span className={r.status === 'ok' ? 'text-success' : r.status === 'partial' ? 'text-amber-600' : 'text-destructive'}>{r.status}</span>,
              r.found,
              r.requests,
              r.failed_requests,
              r.parse_errors,
              seconds(r),
              r.errors?.length ? (
                <details>
                  <summary className="cursor-pointer">{r.errors.length}</summary>
                  {r.errors.map((e, i) => (
                    <p key={i} className="max-w-xs break-all text-xs">
                      {e}
                    </p>
                  ))}
                </details>
              ) : (
                '—'
              ),
            ])}
          />
        )}
      </Panel>
      <SourceStatsPanel refetchInterval={REFRESH_MS} />
    </>
  )
}
