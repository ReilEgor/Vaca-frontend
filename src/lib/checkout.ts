import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { api } from '@/lib/api'
import { queryClient } from '@/lib/query-client'

export type Provider = 'sandbox' | 'liqpay'

interface CheckoutForm {
  url: string
  data: string
  signature: string
}

interface Checkout {
  status: 'pending' | 'paid' | 'failed'
}

export const useProvider = (enabled: boolean) =>
  useQuery({
    queryKey: ['provider'],
    enabled,
    queryFn: async () => (await api.get<{ provider: Provider }>('/billing/provider')).provider,
  })

// goToCheckout creates an order and posts it to the payment page: the card is entered there only.
export async function goToCheckout(choice: { plan?: string; trial?: boolean }) {
  const checkout = await api.post<CheckoutForm>('/billing/checkout', choice)
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = checkout.url
  form.acceptCharset = 'utf-8'
  // LiqPay does not load its card form for a checkout posted with Origin: https://localhost. With no
  // referrer the browser sends Origin: null, which it accepts. The page is left right after.
  const policy = document.createElement('meta')
  policy.name = 'referrer'
  policy.content = 'no-referrer'
  document.head.append(policy)
  for (const name of ['data', 'signature'] as const) {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = name
    input.value = checkout[name]
    form.append(input)
  }
  document.body.append(form)
  form.submit()
}

const MESSAGES = {
  paid: 'The payment was successful.',
  failed: 'The payment was declined. No money was taken.',
  pending: 'The payment is not confirmed yet. This page checks again by itself.',
}

// useCheckoutReturn reports the outcome after the payment page sent the user back with ?order=.
// Coming back proves nothing, so the server asks the provider.
export function useCheckoutReturn(): string {
  const order = useSearchParams()[0].get('order')
  const result = useQuery({
    queryKey: ['checkout', order],
    enabled: !!order,
    queryFn: () => api.post<Checkout>(`/billing/checkout/${encodeURIComponent(order!)}/confirm`),
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? 4000 : false),
  })
  const status = result.data?.status

  useEffect(() => {
    if (status !== 'paid') return
    for (const key of ['billing', 'methods', 'profile', 'transactions']) {
      void queryClient.invalidateQueries({ queryKey: [key] })
    }
  }, [status])

  if (!order) return ''
  if (result.error) return result.error.message
  return status ? MESSAGES[status] : 'Checking the payment…'
}
