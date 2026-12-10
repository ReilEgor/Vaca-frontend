import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import { NewManager } from '@/pages/admin/NewManager'
import { RefundForm } from '@/pages/admin/RefundForm'
import { Pager, Table } from '@/pages/admin/shared'
import { money } from '@/pages/admin/utils'
import { renderWithProviders } from '@/test/render'

vi.mock('@/lib/api', () => ({ api: { post: vi.fn() } }))

beforeEach(() => vi.resetAllMocks())
afterEach(() => vi.restoreAllMocks())

describe('money', () => {
  it.each([
    [999, undefined, '9.99 USD'],
    [0, undefined, '0.00 USD'],
    [150000, 'UAH', '1500.00 UAH'],
  ])('formats %i cents', (cents, currency, expected) => {
    expect(money(cents, currency)).toBe(expected)
  })
})

describe('Table', () => {
  it('shows the rows under the headers', () => {
    render(<Table head={['Name', 'Role']} rows={[['Ann', 'manager']]} empty="No users" />)

    expect(screen.getByRole('columnheader', { name: 'Role' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'manager' })).toBeInTheDocument()
  })

  it('explains an empty list', () => {
    render(<Table head={['Name']} rows={[]} empty="No users" />)

    expect(screen.getByText('No users')).toBeInTheDocument()
  })
})

describe('Pager', () => {
  it('shows the range and moves forward', async () => {
    const onChange = vi.fn()
    render(<Pager offset={0} size={20} total={45} onChange={onChange} />)

    expect(screen.getByText('1–20 of 45')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onChange).toHaveBeenCalledWith(20)
  })

  it('stops at the last page', () => {
    render(<Pager offset={40} size={20} total={45} onChange={() => {}} />)

    expect(screen.getByText('41–45 of 45')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  })
})

describe('RefundForm', () => {
  it('refunds the confirmed part of a charge in cents', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const onRefund = vi.fn()
    render(<RefundForm left={999} currency="USD" disabled={false} onRefund={onRefund} />)

    const amount = screen.getByLabelText('Amount to refund')
    await userEvent.clear(amount)
    await userEvent.type(amount, '2.50')
    await userEvent.click(screen.getByRole('button', { name: 'Refund' }))

    expect(confirm).toHaveBeenCalledWith('Refund 2.50 USD?')
    expect(onRefund).toHaveBeenCalledWith(250)
  })

  it('does nothing without a confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const onRefund = vi.fn()
    render(<RefundForm left={999} currency="USD" disabled={false} onRefund={onRefund} />)

    await userEvent.click(screen.getByRole('button', { name: 'Refund' }))

    expect(onRefund).not.toHaveBeenCalled()
  })
})

describe('NewManager', () => {
  it('creates the account and clears the form', async () => {
    vi.mocked(api.post).mockResolvedValue(undefined)
    renderWithProviders(<NewManager />)

    await userEvent.type(screen.getByLabelText('E-mail'), 'm@vaca.test')
    await userEvent.type(screen.getByLabelText('First name'), 'Max')
    await userEvent.type(screen.getByLabelText('Last name'), 'Roe')
    await userEvent.type(screen.getByLabelText('Temporary password'), 'Demo-pass1')
    await userEvent.click(screen.getByRole('button', { name: 'Create manager' }))

    expect(api.post).toHaveBeenCalledWith('/admin/managers', {
      email: 'm@vaca.test',
      first_name: 'Max',
      last_name: 'Roe',
      password: 'Demo-pass1',
    })
    await waitFor(() => expect(screen.getByLabelText('E-mail')).toHaveValue(''))
  })
})
