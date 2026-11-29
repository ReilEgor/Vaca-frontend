import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Bookmark, ChevronDown, Scale } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Page, QueryState, Select } from '@/components/common'
import { api, query } from '@/lib/api'
import { useMatchParams } from '@/lib/match'
import { Match, MatchDetails } from '@/components/match'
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

const LOGO_TONES = ['bg-[#dfe8ff] text-[#1f3d91]', 'bg-[#d9f2ea] text-[#0d5c46]', 'bg-[#fde8cf] text-[#7a4200]', 'bg-[#f3e2fb] text-[#6b2191]']

// CompanyLogo is a letter tile: the sources give no logos. The tone is stable per company.
function CompanyLogo({ company }: { company: string }) {
  const tone = LOGO_TONES[[...company].reduce((sum, c) => sum + c.charCodeAt(0), 0) % LOGO_TONES.length]
  return (
    <div aria-hidden className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] text-xl font-extrabold uppercase ${tone}`}>
      {company.charAt(0) || '?'}
    </div>
  )
}

function Salary({ value }: { value: string }) {
  if (!value) return <span className="text-sm font-semibold text-muted-foreground">Salary not listed</span>
  return <span className="text-lg font-extrabold text-success">{value}</span>
}

function Skills({ skills }: { skills: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {skills.map((s) => (
        <span key={s} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">
          {s}
        </span>
      ))}
    </div>
  )
}

// Choice is a radio group: the catalog accepts one value per filter.
function Choice({ legend, name, value, options, onChange }: {
  legend: string
  name: string
  value: string
  options: [string, string][]
  onChange: (event: { target: { value: string } }) => void
}) {
  return (
    <fieldset className="space-y-2.5">
      <legend className="font-bold text-muted-foreground">{legend}</legend>
      {[['', 'Any'], ...options].map(([key, label]) => (
        <label key={key} className="flex items-center gap-2.5">
          <input type="radio" name={name} value={key} checked={value === key} onChange={onChange} />
          {label}
        </label>
      ))}
    </fieldset>
  )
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
  const [filtersOpen, setFiltersOpen] = useState(false)

  // The filter offers what the catalog really has.
  const sources = useQuery({ queryKey: ['sources'], queryFn: () => api.get<{ items: { name: string }[] | null }>('/catalog/sources') })

  const mine = useMatchParams()
  const [order, setOrder] = useState<'match' | 'newest'>('match')
  const sort = mine.filled && order === 'match' ? 'match' : ''

  const result = useInfiniteQuery({
    queryKey: ['vacancies', filters, mine.params, sort],
    enabled: !mine.loading,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      api.get<List<Vacancy>>(`/catalog/vacancies${query({ ...filters, ...mine.params, sort, limit: PAGE_SIZE, offset: pageParam })}`),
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
    <Page title="Find your next IT job">
      <form id="vacancy-search" onSubmit={apply} className="flex flex-wrap gap-2.5 rounded-2xl border bg-card p-2">
        <Input className="min-w-48 flex-1 border-0" placeholder="Search by keywords" value={draft.query} onChange={set('query')} />
        <Button type="submit" className="flex-1 px-7 sm:flex-none">
          Search Jobs
        </Button>
      </form>

      <div className="grid items-start gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="space-y-5 rounded-2xl border bg-card p-5 text-sm">
          <h2 className="hidden text-[15px] font-extrabold md:block">Filters</h2>
          <button
            type="button"
            className="!mt-0 flex w-full items-center justify-between text-[15px] font-extrabold md:hidden"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((open) => !open)}
          >
            Filters <ChevronDown className={`h-5 w-5 ${filtersOpen ? 'rotate-180' : ''}`} />
          </button>
          <div className={`space-y-5 md:block ${filtersOpen ? '' : 'hidden'}`}>
            <Choice
              legend="Work format"
              name="work_format"
              value={draft.work_format}
              onChange={set('work_format')}
              options={[['remote', 'Remote'], ['hybrid', 'Hybrid'], ['office', 'Office']]}
            />
            <Choice
              legend="Experience"
              name="experience"
              value={draft.experience}
              onChange={set('experience')}
              options={[['junior', 'Junior'], ['middle', 'Middle'], ['senior', 'Senior'], ['lead', 'Lead']]}
            />
            <label className="flex flex-col gap-1.5 font-bold text-muted-foreground">
              Location
              <Input form="vacancy-search" placeholder="Any city" value={draft.location} onChange={set('location')} />
            </label>
            <label className="flex flex-col gap-1.5 font-bold text-muted-foreground">
              Skill
              <Input form="vacancy-search" placeholder="e.g. Go" value={draft.skill} onChange={set('skill')} />
            </label>
            <label className="flex flex-col gap-1.5 font-bold text-muted-foreground">
              Source
              <Select value={draft.source} onChange={set('source')}>
                <option value="">All sources</option>
                {(sources.data?.items ?? []).map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </label>
            <Button type="submit" form="vacancy-search" variant="secondary" className="w-full">
              Apply Filters
            </Button>
          </div>
        </aside>

        <section className="space-y-3.5">
          <QueryState loading={mine.loading || result.isLoading} error={result.error} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            {result.data && <Muted>{result.data.pages[0].total} vacancies found</Muted>}
            {mine.filled && (
              <Select aria-label="Sort" value={order} onChange={(e) => setOrder(e.target.value as 'match' | 'newest')}>
                <option value="match">Best match for you</option>
                <option value="newest">Newest first</option>
              </Select>
            )}
          </div>
          {!mine.loading && !mine.filled && (
            <Muted>
              <Link className="underline" to="/profile">
                Fill in your profile
              </Link>{' '}
              to see how well each vacancy matches you.
            </Muted>
          )}
          {items.map((v) => (
            <article key={v.id} className="flex flex-wrap gap-4 rounded-2xl border bg-card p-5">
              <CompanyLogo company={v.company} />
              <div className="min-w-0 flex-1 basis-72 space-y-2">
                <h2 className="text-lg font-bold">{v.title}</h2>
                <Muted>{[v.company, v.location, v.source].filter(Boolean).join(' · ')}</Muted>
                <Skills skills={v.skills} />
                <MatchDetails match={v.match} />
              </div>
              <div className="ml-auto flex flex-col items-end gap-3">
                <Match match={v.match} />
                <Salary value={v.salary} />
                <div className="flex gap-2">
                  <Actions vacancy={v} />
                  <Button asChild className="bg-foreground hover:bg-foreground/90">
                    <Link to={`/vacancies/${v.id}`}>View Details</Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
          <div ref={sentinel}>{hasNextPage && <Muted>Loading more intelligent matches...</Muted>}</div>
        </section>
      </div>
    </Page>
  )
}

export function VacancyPage() {
  const { id } = useParams()
  const mine = useMatchParams()
  const result = useQuery({
    queryKey: ['vacancy', id, mine.params],
    enabled: !mine.loading,
    queryFn: () => api.get<Vacancy>(`/catalog/vacancies/${id}${query(mine.params)}`),
  })
  const vacancy = result.data

  // Every opened vacancy goes to the view history.
  const opened = vacancy?.id
  useEffect(() => {
    if (vacancy) {
      api.post('/users/me/history', toRef(vacancy)).catch(() => undefined)
    }
    // once per opened vacancy, not on every refetch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened])

  if (!vacancy) {
    return (
      <Page title="Vacancy">
        <QueryState loading={result.isLoading} error={result.error} />
      </Page>
    )
  }
  return (
    <Page title={vacancy.title}>
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5">
        <CompanyLogo company={vacancy.company} />
        <div className="min-w-0 flex-1 basis-72 space-y-2">
          <Muted>{[vacancy.company, vacancy.location, vacancy.source].filter(Boolean).join(' · ')}</Muted>
          <Salary value={vacancy.salary} />
          <Skills skills={vacancy.skills} />
          <Match match={vacancy.match} />
          <MatchDetails match={vacancy.match} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Actions vacancy={vacancy} />
          <Button asChild>
            <a href={vacancy.link} target="_blank" rel="noopener noreferrer">
              Open original
            </a>
          </Button>
        </div>
      </div>
      <div className="space-y-6 rounded-2xl border bg-card p-6">
        {[
          ['Description', vacancy.description],
          ['Requirements', vacancy.requirements],
          ['About the company', vacancy.about],
        ].map(
          ([title, text]) =>
            text && (
              <section key={title} className="max-w-3xl">
                <h2 className="mb-2 text-lg font-bold">{title}</h2>
                <p className="whitespace-pre-line text-[15px] leading-relaxed">{text}</p>
              </section>
            ),
        )}
      </div>
    </Page>
  )
}

export function ComparePage() {
  const { ids, toggle, clear } = useCompareStore()
  const mine = useMatchParams()
  const results = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['vacancy', String(id), mine.params],
      enabled: !mine.loading,
      queryFn: () => api.get<Vacancy>(`/catalog/vacancies/${id}${query(mine.params)}`),
    })),
  })
  const vacancies = results.flatMap((r) => (r.data ? [r.data] : []))
  const rows: [string, (v: Vacancy) => string][] = [
    ['Match', (v) => (v.match ? `${v.match.percent}%` : '')],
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
          <div className="overflow-x-auto rounded-2xl border bg-card p-3">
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
