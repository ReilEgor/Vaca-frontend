import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import { useMatchParams } from '@/lib/match'
import { wrapper } from '@/test/render'

vi.mock('@/lib/api', () => ({ api: { get: vi.fn() } }))

beforeEach(() => vi.resetAllMocks())

describe('useMatchParams', () => {
  it('turns the profile into the parameters of the search', async () => {
    vi.mocked(api.get).mockResolvedValue({
      tech_stack: ['Go', 'Docker'],
      experience: 'middle',
      location: 'Київ',
      expected_salary: 3000,
      work_format: 'remote',
    })
    const { result } = renderHook(() => useMatchParams(), { wrapper: wrapper() })

    await waitFor(() => expect(result.current.filled).toBe(true))
    expect(result.current.params).toEqual({
      my_stack: 'Go,Docker',
      my_level: 'middle',
      my_city: 'Київ',
      my_salary: 3000,
      my_format: 'remote',
    })
  })

  it('stays empty for a profile without data', async () => {
    vi.mocked(api.get).mockResolvedValue({ tech_stack: [], experience: '', location: '', expected_salary: 0, work_format: '' })
    const { result } = renderHook(() => useMatchParams(), { wrapper: wrapper() })

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.filled).toBe(false)
  })
})
