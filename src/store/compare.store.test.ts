import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_COMPARED, useCompareStore } from '@/store/compare.store'

const ids = () => useCompareStore.getState().ids
const toggle = (...values: number[]) => values.forEach((v) => useCompareStore.getState().toggle(v))

beforeEach(() => useCompareStore.getState().clear())

describe('compare store', () => {
  it('adds a vacancy and removes it on the second toggle', () => {
    toggle(1, 2)
    expect(ids()).toEqual([1, 2])

    toggle(1)
    expect(ids()).toEqual([2])
  })

  it('keeps only the last vacancies over the limit', () => {
    toggle(1, 2, 3, 4, 5)

    expect(ids()).toHaveLength(MAX_COMPARED)
    expect(ids()).toEqual([2, 3, 4, 5])
  })

  it('saves the selection for the next visit', () => {
    toggle(7)

    expect(localStorage.getItem('vaca.compare')).toBe('[7]')
  })

  it('starts empty when the saved selection is broken', async () => {
    localStorage.setItem('vaca.compare', '{broken')
    vi.resetModules()
    const fresh = await import('@/store/compare.store')

    expect(fresh.useCompareStore.getState().ids).toEqual([])
  })
})
