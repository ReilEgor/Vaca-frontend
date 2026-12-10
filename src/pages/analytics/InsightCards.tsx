import { useState } from 'react'
import { Muted, Panel } from '@/components/common'
import { Table } from '@/pages/admin/shared'
import type { Insights } from '@/types'

const usd = (value: number) => (value ? `$${value.toLocaleString('en-US')}` : '—')
const signed = (value: number) => (value > 0 ? `+${value}` : String(value))

type Card = 'growth' | 'leader' | 'trending'

// InsightCards are the three cards under the dashboard; each opens its extended report.
export function InsightCards({ insights }: Readonly<{ insights: Insights }>) {
  const [open, setOpen] = useState<Card>()
  const { salary_growth: growth, market_leaders: leaders, trending } = insights
  const change = growth.change_percent
  // Without vacancies in the earlier period every technology would look like it is growing.
  const hasHistory = trending.some((t) => t.previous > 0)
  const top = trending[0]

  const trendNote = () => {
    if (!top) return 'No technologies in the last 30 days'
    if (!hasHistory) return `${top.current} vacancies in 30 days; no earlier data to compare with yet`
    return `${signed(top.current - top.previous)} vacancies against the 30 days before`
  }
  const cards: { id: Card; title: string; value: string; note: string }[] = [
    {
      id: 'growth',
      title: 'Salary Growth',
      value: change === null ? '—' : `${signed(change)}%`,
      note: change === null ? 'Needs salaries from at least two months' : 'Median salary, last month against the first',
    },
    {
      id: 'leader',
      title: 'Market Leader',
      value: leaders[0]?.name ?? '—',
      note: leaders[0] ? `${leaders[0].vacancies} vacancies, the most of any company` : 'No companies in this selection',
    },
    {
      id: 'trending',
      title: 'Trending Tech',
      value: top?.name ?? '—',
      note: trendNote(),
    },
  ]

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            aria-expanded={open === card.id}
            onClick={() => setOpen((current) => (current === card.id ? undefined : card.id))}
            className={`space-y-1 rounded-2xl border bg-card p-5 text-left hover:border-primary ${open === card.id ? 'border-primary' : ''}`}
          >
            <span className="block text-sm font-bold text-muted-foreground">{card.title}</span>
            <span className="block truncate text-2xl font-extrabold">{card.value}</span>
            <span className="block text-sm text-muted-foreground">{card.note}</span>
          </button>
        ))}
      </div>

      {open === 'growth' && (
        <Panel title="Salary growth and forecast">
          <Table
            empty="No data."
            head={['Month', 'Vacancies', 'With salary', 'Median']}
            rows={[
              ...growth.points.map((p) => [p.month, p.vacancies, p.vacancies_with_salary, usd(p.median_salary_usd)]),
              ...(growth.forecast
                ? [[`${growth.forecast.month} (forecast)`, '—', '—', usd(growth.forecast.median_salary_usd)]]
                : []),
            ]}
          />
          <Muted>
            {growth.forecast
              ? 'The forecast continues a straight line through the monthly medians; it ignores seasons and sudden changes.'
              : 'A forecast needs salaries from at least three months.'}
          </Muted>
        </Panel>
      )}
      {open === 'leader' && (
        <Panel title="Companies hiring the most">
          <Table
            empty="No data."
            head={['Company', 'Vacancies', 'With salary', 'Median']}
            rows={leaders.map((g) => [g.name, g.vacancies, g.vacancies_with_salary, usd(g.median_salary_usd)])}
          />
        </Panel>
      )}
      {open === 'trending' && (
        <Panel title="Technology trends">
          <Table
            empty="No data."
            head={['Technology', 'Last 30 days', '30 days before', 'Change']}
            rows={trending.map((t) => [t.name, t.current, t.previous, hasHistory ? signed(t.current - t.previous) : '—'])}
          />
          <Muted>The windows end at the end of the selected period.</Muted>
        </Panel>
      )}
    </>
  )
}
