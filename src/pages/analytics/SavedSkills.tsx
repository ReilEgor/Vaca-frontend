import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Bars } from '@/components/Bars'
import { Muted, Panel, QueryState } from '@/components/common'
import { api } from '@/lib/api'
import type { List, VacancyRef } from '@/types'

const PAGE = 100
const MAX_SAVED = 500
const SHOWN = 10

async function savedSkills() {
  const ids: string[] = []
  for (let offset = 0; offset < MAX_SAVED; offset += PAGE) {
    const page = await api.get<List<VacancyRef>>(`/users/me/saved?limit=${PAGE}&offset=${offset}`)
    ids.push(...page.items.map((v) => v.vacancy_id))
    if (page.items.length === 0 || ids.length >= page.total) break
  }
  if (ids.length === 0) return { saved: 0, skills: [] }
  const { items } = await api.get<{ items: { name: string; vacancies: number }[] | null }>(`/analytics/skills?ids=${ids.join(',')}`)
  return { saved: ids.length, skills: items ?? [] }
}

// SavedSkills ranks the technologies of the vacancies the user has saved.
export function SavedSkills() {
  const result = useQuery({ queryKey: ['saved', 'skill-rating'], queryFn: savedSkills })
  const data = result.data
  return (
    <Panel title="Most popular skills in your saved jobs">
      <QueryState loading={result.isLoading} error={result.error} />
      {data && data.saved === 0 && (
        <Muted>
          Save vacancies on the <Link className="underline" to="/vacancies">Vacancies</Link> page to see what they ask for.
        </Muted>
      )}
      {data && data.saved > 0 && data.skills.length === 0 && <Muted>No known technologies in your saved jobs.</Muted>}
      {data && data.skills.length > 0 && (
        <>
          <Muted>Based on {data.saved} saved vacancies.</Muted>
          <Bars unit="jobs" rows={data.skills.slice(0, SHOWN).map((s) => ({ label: s.name, value: s.vacancies }))} />
        </>
      )}
    </Panel>
  )
}
