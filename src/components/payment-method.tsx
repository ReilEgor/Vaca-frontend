import { useState, type SyntheticEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { queryClient } from '@/lib/query-client'
import type { PaymentMethod } from '@/types'

// EditMethod renames a stored card and corrects its expiry date. The number is never stored, so
// another card is added instead; the date of a card kept by the provider cannot be changed here.
export function EditMethod({ method, onClose }: Readonly<{ method: PaymentMethod; onClose: () => void }>) {
  const [label, setLabel] = useState(method.label)
  const [expiry, setExpiry] = useState(method.hosted ? '' : `${String(method.exp_month).padStart(2, '0')}/${method.exp_year}`)

  const save = useMutation({
    mutationFn: () => {
      if (method.hosted) return api.patch(`/billing/payment-methods/${method.id}`, { label })
      const [month, year] = expiry.split('/').map((x) => Number(x.trim()))
      return api.patch(`/billing/payment-methods/${method.id}`, { label, exp_month: month, exp_year: year < 100 ? 2000 + year : year })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['methods'] })
      toast.success('Card updated')
      onClose()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <Input className="w-48" aria-label="Card name" placeholder="Card name" maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} />
      {!method.hosted && (
        <Input className="w-28" aria-label="Expiry date" placeholder="MM/YY" pattern="\s*\d{1,2}\s*/\s*(\d{2}|\d{4})\s*" required value={expiry} onChange={(e) => setExpiry(e.target.value)} />
      )}
      <Button size="sm" type="submit" disabled={save.isPending}>
        Save
      </Button>
      <Button size="sm" type="button" variant="ghost" onClick={onClose}>
        Cancel
      </Button>
    </form>
  )
}
