import { useState, type SyntheticEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Panel, QueryState } from '@/components/common'
import { Field, Table } from '@/pages/admin/shared'
import { api, query } from '@/lib/api'
import type { Report, StatGroup } from '@/types/admin'

const day = (date: Date) => date.toISOString().slice(0, 10)

const initial = () => {
  const from = new Date()
  from.setMonth(from.getMonth() - 1)
  return { from: day(from), to: day(new Date()), skill: '' }
}

// csvCell quotes a value and keeps a spreadsheet from reading it as a formula.
const csvCell = (value: string | number) => {
  const text = String(value)
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

function download(report: Report) {
  const rows: (string | number)[][] = [['section', 'name', 'vacancies', 'with salary', 'median salary, USD']]
  for (const p of report.salary_trend ?? []) rows.push(['month', p.month, p.vacancies, p.vacancies_with_salary, p.median_salary_usd])
  const groups: [string, StatGroup[]][] = [
    ['skill', report.demand ?? []],
    ['city', report.hubs ?? []],
    ['work format', report.formats ?? []],
  ]
  for (const [section, items] of groups) {
    for (const g of items) rows.push([section, g.name, g.vacancies, g.vacancies_with_salary, g.median_salary_usd])
  }
  const blob = new Blob(['﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `market-report-${day(new Date(report.from))}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

const groupRows = (items: StatGroup[] | null) => (items ?? []).map((g) => [g.name, g.vacancies, g.vacancies_with_salary, g.median_salary_usd || '—'])

export function ReportSection() {
  const [draft, setDraft] = useState(initial)
  const [filters, setFilters] = useState(draft)
  const report = useQuery({ queryKey: ['admin-report', filters], queryFn: () => api.get<Report>(`/analytics/report${query(filters)}`) })
  const set = (key: keyof typeof draft) => (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [key]: e.target.value }))
  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    setFilters(draft)
  }
  const data = report.data

  return (
    <>
      <Panel title="Market report">
        <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
          <Field label="From">
            <Input type="date" required value={draft.from} onChange={set('from')} />
          </Field>
          <Field label="To">
            <Input type="date" required value={draft.to} onChange={set('to')} />
          </Field>
          <Field label="Technology">
            <Input placeholder="any" value={draft.skill} onChange={set('skill')} />
          </Field>
          <Button type="submit">Generate</Button>
          <Button type="button" variant="outline" disabled={!data} onClick={() => data && download(data)}>
            Download CSV
          </Button>
        </form>
        <QueryState loading={report.isLoading} error={report.error} />
      </Panel>
      {data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="By month">
            <Table
              empty="No data for the period."
              head={['Month', 'Vacancies', 'With salary', 'Median, USD']}
              rows={(data.salary_trend ?? []).map((p) => [p.month, p.vacancies, p.vacancies_with_salary, p.median_salary_usd || '—'])}
            />
          </Panel>
          <Panel title="Technologies">
            <Table empty="No data." head={['Technology', 'Vacancies', 'With salary', 'Median, USD']} rows={groupRows(data.demand)} />
          </Panel>
          <Panel title="Cities">
            <Table empty="No data." head={['City', 'Vacancies', 'With salary', 'Median, USD']} rows={groupRows(data.hubs)} />
          </Panel>
          <Panel title="Work formats">
            <Table empty="No data." head={['Format', 'Vacancies', 'With salary', 'Median, USD']} rows={groupRows(data.formats)} />
          </Panel>
        </div>
      )}
    </>
  )
}
