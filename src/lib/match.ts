import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Profile } from '@/types'

// useMatchParams turns the profile into the parameters the catalog compares vacancies with. Without a
// profile (or while the UserService is down) the search still works, only without percentages.
export function useMatchParams() {
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api.get<Profile>('/users/me'), retry: 1 })
  const p = profile.data
  const params = {
    my_stack: p?.tech_stack?.join(',') ?? '',
    my_level: p?.experience ?? '',
    my_city: p?.location ?? '',
    my_salary: p?.expected_salary || '',
    my_format: p?.work_format ?? '',
  }
  return { params, filled: Object.values(params).some(Boolean), loading: profile.isLoading }
}
