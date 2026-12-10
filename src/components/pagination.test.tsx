import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Pagination } from '@/components/pagination'

describe('Pagination', () => {
  it('is hidden for a single page', () => {
    const { container } = render(<Pagination current={1} total={1} onSelect={() => {}} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('marks the current page', () => {
    render(<Pagination current={3} total={5} onSelect={() => {}} />)

    expect(screen.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page')
  })

  it('moves to the chosen page and to the neighbours', async () => {
    const onSelect = vi.fn()
    render(<Pagination current={3} total={10} onSelect={onSelect} />)

    await userEvent.click(screen.getByRole('button', { name: 'Page 10' }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))

    expect(onSelect.mock.calls).toEqual([[10], [4], [2]])
  })

  it('disables the button leading out of the results', () => {
    render(<Pagination current={1} total={4} onSelect={() => {}} />)

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled()
  })
})
