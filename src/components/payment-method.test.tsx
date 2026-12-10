import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EditMethod } from '@/components/payment-method'
import { api } from '@/lib/api'
import { renderWithProviders } from '@/test/render'
import type { PaymentMethod } from '@/types'

vi.mock('@/lib/api', () => ({ api: { patch: vi.fn() } }))

const card: PaymentMethod = { id: 5, brand: 'visa', last4: '4242', exp_month: 3, exp_year: 2029, is_default: true, hosted: false, label: 'Work' }

beforeEach(() => vi.resetAllMocks())

describe('EditMethod', () => {
  it('saves the new name and expiry date with a full year', async () => {
    vi.mocked(api.patch).mockResolvedValue(undefined)
    const onClose = vi.fn()
    renderWithProviders(<EditMethod method={card} onClose={onClose} />)

    const expiry = screen.getByLabelText('Expiry date')
    expect(expiry).toHaveValue('03/2029')
    await userEvent.clear(expiry)
    await userEvent.type(expiry, '11/31')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(api.patch).toHaveBeenCalledWith('/billing/payment-methods/5', { label: 'Work', exp_month: 11, exp_year: 2031 })
  })

  it('changes only the name of a card kept by the provider', async () => {
    vi.mocked(api.patch).mockResolvedValue(undefined)
    renderWithProviders(<EditMethod method={{ ...card, hosted: true }} onClose={() => {}} />)

    expect(screen.queryByLabelText('Expiry date')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/billing/payment-methods/5', { label: 'Work' }))
  })

  it('closes without saving on cancel', async () => {
    const onClose = vi.fn()
    renderWithProviders(<EditMethod method={card} onClose={onClose} />)

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalled()
    expect(api.patch).not.toHaveBeenCalled()
  })
})
