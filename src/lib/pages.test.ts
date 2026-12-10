import { describe, expect, it } from 'vitest'
import { pageNumbers } from '@/lib/pages'

describe('pageNumbers', () => {
  it.each([
    ['shows every page of a short list', 1, 1, 3, [1, 2, 3]],
    ['skips pages before the last one', 1, 1, 10, [1, 2, null, 10]],
    ['skips pages on both sides of the middle', 5, 5, 10, [1, null, 4, 5, 6, null, 10]],
    ['shows a single skipped page instead of the dots', 4, 4, 10, [1, 2, 3, 4, 5, null, 10]],
    ['skips pages after the first one', 10, 10, 10, [1, null, 9, 10]],
    ['covers a range of loaded pages', 3, 5, 9, [1, 2, 3, 4, 5, 6, null, 9]],
    ['shows the only page', 1, 1, 1, [1]],
  ])('%s', (_name, from, to, total, expected) => {
    expect(pageNumbers(from, to, total)).toEqual(expected)
  })
})
