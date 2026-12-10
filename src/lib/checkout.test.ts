import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import { goToCheckout, useCheckoutReturn } from '@/lib/checkout'
import { wrapper } from '@/test/render'

vi.mock('@/lib/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }))

beforeEach(() => vi.resetAllMocks())
afterEach(() => {
  document.body.innerHTML = ''
  document.head.innerHTML = ''
  vi.restoreAllMocks()
})

describe('goToCheckout', () => {
  it('posts the signed order to the payment page without a referrer', async () => {
    vi.mocked(api.post).mockResolvedValue({ url: 'https://pay.example/checkout', data: 'order', signature: 'sig' })
    const submit = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {})

    await goToCheckout({ plan: 'pro' })

    const form = document.querySelector('form')!
    expect(form.action).toBe('https://pay.example/checkout')
    expect(form.method).toBe('post')
    expect(Object.fromEntries(new FormData(form))).toEqual({ data: 'order', signature: 'sig' })
    expect(document.querySelector('meta[name=referrer]')).toHaveAttribute('content', 'no-referrer')
    expect(submit).toHaveBeenCalled()
  })
})

describe('useCheckoutReturn', () => {
  it('says nothing without an order in the address', () => {
    const { result } = renderHook(() => useCheckoutReturn(), { wrapper: wrapper('/pricing') })

    expect(result.current).toBe('')
    expect(api.post).not.toHaveBeenCalled()
  })

  it.each([
    ['paid', 'The payment was successful.'],
    ['failed', 'The payment was declined. No money was taken.'],
  ])('asks the server about a %s order', async (status, message) => {
    vi.mocked(api.post).mockResolvedValue({ status })
    const { result } = renderHook(() => useCheckoutReturn(), { wrapper: wrapper('/pricing?order=a1') })

    await waitFor(() => expect(result.current).toBe(message))
    expect(api.post).toHaveBeenCalledWith('/billing/checkout/a1/confirm')
  })
})
