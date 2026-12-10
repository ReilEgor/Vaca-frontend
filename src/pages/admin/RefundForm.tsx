import { useState, type SyntheticEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { money } from '@/pages/admin/utils'

// RefundForm returns a part of a charge or all that is left of it.
export function RefundForm({ left, currency, disabled, onRefund }: Readonly<{
  left: number
  currency: string
  disabled: boolean
  onRefund: (cents: number) => void
}>) {
  const [amount, setAmount] = useState((left / 100).toFixed(2))

  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    const cents = Math.round(Number(amount) * 100)
    if (window.confirm(`Refund ${money(cents, currency)}?`)) onRefund(cents)
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <Input className="w-24" type="number" step="0.01" min="0.01" max={(left / 100).toFixed(2)} required aria-label="Amount to refund" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <Button size="sm" type="submit" variant="outline" disabled={disabled}>
        Refund
      </Button>
    </form>
  )
}
