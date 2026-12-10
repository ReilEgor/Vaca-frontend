import { useState, type SyntheticEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Page, Panel, QueryState } from '@/components/common'
import { api } from '@/lib/api'
import { login } from '@/lib/auth'
import { goToCheckout, useProvider } from '@/lib/checkout'
import { queryClient } from '@/lib/query-client'
import { useAuthStore } from '@/store/auth.store'
import type { Billing, PaymentMethod, Plan } from '@/types'

const price = (p: Plan) => `$${(p.price_cents / 100).toFixed(p.price_cents ? 2 : 0)}/mo`

const refresh = () =>
  Promise.all(['billing', 'methods', 'profile', 'transactions'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })))

// CardForm stands in for the hosted card form of a payment gateway. The sandbox creates a token locally;
// the card number is never sent to the server.
export function CardForm({ onAdded }: Readonly<{ onAdded: () => void }>) {
  const [number, setNumber] = useState('')
  const [expiry, setExpiry] = useState('')

  const add = useMutation({
    mutationFn: () => {
      const digits = number.replace(/\D/g, '')
      const [month, year] = expiry.split('/').map((x) => Number(x.trim()))
      return api.post('/billing/payment-methods', {
        token: `tok_${crypto.randomUUID()}`,
        brand: digits.startsWith('4') ? 'visa' : 'mastercard',
        last4: digits.slice(-4),
        exp_month: month,
        exp_year: year < 100 ? 2000 + year : year,
        is_default: true,
      })
    },
    onSuccess: async () => {
      setNumber('')
      setExpiry('')
      await refresh()
      onAdded()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    add.mutate()
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <Muted>Sandbox payment: no money is charged. Use any test number, e.g. 4242 4242 4242 4242.</Muted>
      <Input required inputMode="numeric" autoComplete="off" placeholder="Card number" value={number} onChange={(e) => setNumber(e.target.value)} />
      <Input required placeholder="MM/YY" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
      <Button type="submit" disabled={add.isPending}>
        Add card
      </Button>
    </form>
  )
}

export function PricingPage() {
  const user = useAuthStore((s) => s.user)
  const [pending, setPending] = useState<{ plan: string; trial: boolean }>()
  const plans = useQuery({ queryKey: ['plans'], queryFn: () => api.get<{ items: Plan[] }>('/billing/plans') })
  const billing = useQuery({ queryKey: ['billing'], enabled: !!user, queryFn: () => api.get<Billing>('/billing/subscription') })
  const methods = useQuery({
    queryKey: ['methods'],
    enabled: !!user,
    queryFn: () => api.get<{ items: PaymentMethod[] }>('/billing/payment-methods'),
  })

  const provider = useProvider(!!user)
  const checkout = useMutation({ mutationFn: goToCheckout, onError: (error: Error) => toast.error(error.message) })

  const subscribe = useMutation({
    mutationFn: (choice: { plan: string; trial: boolean }) => api.post('/billing/subscription', choice),
    onSuccess: async () => {
      setPending(undefined)
      await refresh()
      toast.success('Your plan is updated')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const choose = (plan: string, trial: boolean) => {
    if (!user) return void login()
    const paid = !!plans.data?.items.find((p) => p.code === plan)?.price_cents
    const hosted = provider.data === 'liqpay'
    // A paid plan needs a payment method first: on the LiqPay page, or in the sandbox form.
    const hasCard = methods.data?.items.some((m) => m.is_default && (!hosted || m.hosted))
    if (paid && !hasCard) return hosted ? checkout.mutate({ plan, trial }) : setPending({ plan, trial })
    subscribe.mutate({ plan, trial })
  }
  const current = billing.data?.plan ?? 'default'

  return (
    <Page title="Choose Your Plan">
      <QueryState loading={plans.isLoading} error={plans.error} />
      <div className="grid gap-4 md:grid-cols-2">
        {plans.data?.items.map((plan) => {
          const isCurrent = !!user && current === plan.code && (plan.code === 'default' || billing.data?.auto_renew)
          const trial = plan.trial_days > 0 && !billing.data?.trial_used
          let action = 'Switch to Default'
          if (isCurrent) action = 'Current Plan'
          else if (trial) action = 'Start Free Trial'
          else if (plan.price_cents) action = 'Subscribe'
          return (
            <Panel key={plan.code} title={`${plan.name} — ${price(plan)}`}>
              {trial && <p className="text-sm font-bold text-primary">{plan.trial_days}-day free trial</p>}
              <ul className="list-disc pl-5 text-sm">
                {plan.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <Button disabled={isCurrent || subscribe.isPending || checkout.isPending || (!!user && provider.isLoading)} onClick={() => choose(plan.code, trial)}>
                {action}
              </Button>
            </Panel>
          )
        })}
      </div>
      {pending && (
        <Panel title="Connect a payment method">
          <CardForm onAdded={() => subscribe.mutate(pending)} />
        </Panel>
      )}
    </Page>
  )
}
