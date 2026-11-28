import { create } from 'zustand'

export const MAX_COMPARED = 4

interface CompareState {
  ids: number[]
  toggle: (id: number) => void
  clear: () => void
}

const KEY = 'vaca.compare'

function load(): number[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as number[]
  } catch {
    return []
  }
}

function store(ids: number[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids))
  } catch {
    // private mode: the selection just does not survive a reload
  }
  return { ids }
}

export const useCompareStore = create<CompareState>((set) => ({
  ids: load(),
  toggle: (id) =>
    set(({ ids }) =>
      store(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-MAX_COMPARED)),
    ),
  clear: () => set(store([])),
}))
