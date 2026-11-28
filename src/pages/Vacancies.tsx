import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Bookmark, Scale } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Muted, Page, QueryState, Select } from '@/components/common'
import { api, query } from '@/lib/api'
import { queryClient } from '@/lib/query-client'
import { MAX_COMPARED, useCompareStore } from '@/store/compare.store'
import type { List, Vacancy, VacancyRef } from '@/types'

const PAGE_SIZE = 20
const EMPTY = { query: '', location: '', source: '', work_format: '', experience: '', skill: '' }

const toRef = (v: Vacancy): VacancyRef => ({
  vacancy_id: String(v.id),
  title: v.title,
  company: v.company,
  location: v.location,
  salary: v.salary,
  link: v.link,
})

async function save(v: Vacancy) {
  try {
    await api.put(`/users/me/saved/${v.id}`, toRef(v))
    await queryClient.invalidateQueries({ queryKey: ['saved'] })
    toast.success('Saved to your jobs')
  } catch (error) {
    toast.error((error as Error).message)
  }
}

function Actions({ vacancy }: { vacancy: Vacancy }) {
  const { ids, toggle } = useCompareStore()
  const compared = ids.includes(vacancy.id)
  return (
    <div className="flex gap-2">
      <Button size="icon" variant="outline" aria-label="Save vacancy" onClick={() => save(vacancy)}>
        <Bookmark />
      </Button>
      <Button
        size="icon"
        variant={compared ? 'default' : 'outline'}
        aria-label="Add to comparison"
        aria-pressed={compared}
        onClick={() => toggle(vacancy.id)}
      >
        <Scale />
      </Button>
    </div>
  )
}

export function VacanciesPage() {
  const [draft, setDraft] = useState(EMPTY)
  const [filters, setFilters] = useState(EMPTY)
  const sentinel = useRef<HTMLDivElement>(null)

  const result = useInfiniteQuery({
    queryKey: ['vacancies', filters],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      api.get<List<Vacancy>>(`/catalog/vacancies${query({ ...filters, limit: PAGE_SIZE, offset: pageParam })}`),
    getNextPageParam: (last, pages) => {
      const loaded = pages.length * PAGE_SIZE
      return loaded < last.total && last.items.length > 0 ? loaded : undefined
    },
  })
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = result

  // Load more when the end of the list scrolls into view.
  useEffect(() => {
    const node = sentinel.current
    if (!node || !hasNextPage) return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !isFetchingNextPage) void fetchNextPage()
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const set = (key: keyof typeof EMPTY) => (event: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [key]: event.target.value }))
  const apply = (event: FormEvent) => {
    event.preventDefault()
    setFilters(draft)
  }
  const items = result.data?.pages.flatMap((p) => p.items) ?? []

  return (
    <Page title="Vacancies">
      <form onSubmit={apply} className="space-y-4">
        <div className="flex gap-2">
          <Input placeholder="Search by keywords" value={draft.query} onChange={set('query')} />
          <Button type="submit">Search Jobs</Button>
        </div>
        <div className="grid gap-6 md:grid-cols-[220px_1fr]">
          <aside className="space-y-3">
            <Select aria-label="Source" value={draft.source} onChange={set('source')}>
              <option value="">All sources</option>
              <option value="dou.ua">DOU</option>
              <option value="djinni.co">Djinni</option>
            </Select>
            <Input placeholder="Location" value={draft.location} onChange={set('location')} />
            <Select aria-label="Work format" value={draft.work_format} onChange={set('work_format')}>
              <option value="">Any format</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="office">Office</option>
            </Select>
            <Select aria-label="Experience" value={draft.experience} onChange={set('experience')}>
              <option value="">Any experience</option>
              <option value="junior">Junior</option>
              <option value="middle">Middle</option>
              <option value="senior">Senior</option>
              <option value="lead">Lead</option>
            </Select>
            <Input placeholder="Skill, e.g. Go" value={draft.skill} onChange={set('skill')} />
            <Button type="submit" variant="secondary" className="w-full">
              Apply Filters
            </Button>
          </aside>

          <section className="space-y-3">
            <QueryState loading={result.isLoading} error={result.error} />
            {result.data && <Muted>{result.data.pages[0].total} vacancies found</Muted>}
            {items.map((v) => (
              <Card key={v.id}>
                <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <h2 className="font-semibold">{v.title}</h2>
                    <Muted>{[v.company, v.location, v.salary, v.source].filter(Boolean).join(' · ')}</Muted>
                    <div className="flex flex-wrap gap-1">
                      {v.skills.map((s) => (
                        <span key={s} className="rounded-full bg-secondary px-2 py-0.5 text-xs">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Actions vacancy={v} />
                    <Button asChild size="sm">
                      <Link to={`/vacancies/${v.id}`}>View Details</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            <div ref={sentinel}>{hasNextPage && <Muted>Loading more intelligent matches...</Muted>}</div>
          </section>
        </div>
      </form>
    </Page>
  )
}

export function VacancyPage() {
  const { id } = useParams()
  const result = useQuery({ queryKey: ['vacancy', id], queryFn: () => api.get<Vacancy>(`/catalog/vacancies/${id}`) })
  const vacancy = result.data

  // Every opened vacancy goes to the view history.
  useEffect(() => {
    if (vacancy) {
      api.post('/users/me/history', toRef(vacancy)).catch(() => undefined)
    }
  }, [vacancy])

  if (!vacancy) {
    return (
      <Page title="Vacancy">
        <QueryState loading={result.isLoading} error={result.error} />
      </Page>
    )
  }
  return (
    <Page title={vacancy.title}>
      <Muted>{[vacancy.company, vacancy.location, vacancy.salary].filter(Boolean).join(' · ')}</Muted>
      <div className="flex gap-2">
        <Actions vacancy={vacancy} />
        <Button asChild>
          <a href={vacancy.link} target="_blank" rel="noopener noreferrer">
            Open original
          </a>
        </Button>
      </div>
      {[
        ['Description', vacancy.description],
        ['Requirements', vacancy.requirements],
        ['About the company', vacancy.about],
      ].map(
        ([title, text]) =>
          text && (
            <section key={title}>
              <h2 className="mb-1 font-semibold">{title}</h2>
              <p className="whitespace-pre-line text-sm">{text}</p>
            </section>
          ),
      )}
    </Page>
  )
}

export function ComparePage() {
  const { ids, toggle, clear } = useCompareStore()
  const results = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['vacancy', String(id)],
      queryFn: () => api.get<Vacancy>(`/catalog/vacancies/${id}`),
    })),
  })
  const vacancies = results.flatMap((r) => (r.data ? [r.data] : []))
  const rows: [string, (v: Vacancy) => string][] = [
    ['Company', (v) => v.company],
    ['Salary', (v) => v.salary],
    ['Location', (v) => v.location],
    ['Format', (v) => v.work_format],
    ['Experience', (v) => v.experience],
    ['Skills', (v) => v.skills.join(', ')],
    ['Source', (v) => v.source],
  ]

  return (
    <Page title="Compare Jobs">
      {ids.length === 0 ? (
        <Muted>Add up to {MAX_COMPARED} vacancies with the scales button on the Vacancies page.</Muted>
      ) : (
        <>
          <Button variant="outline" size="sm" onClick={clear}>
            Clear comparison
          </Button>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="p-2" />
                  {vacancies.map((v) => (
                    <th key={v.id} className="min-w-48 p-2 align-top">
                      <Link className="underline" to={`/vacancies/${v.id}`}>
                        {v.title}
                      </Link>
                      <Button variant="link" size="sm" onClick={() => toggle(v.id)}>
                        Remove
                      </Button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, value]) => (
                  <tr key={name} className="border-t">
                    <th className="p-2 font-medium">{name}</th>
                    {vacancies.map((v) => (
                      <td key={v.id} className="p-2">
                        {value(v) || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Page>
  )
}
