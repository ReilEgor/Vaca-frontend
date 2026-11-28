import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { queryClient } from '@/lib/query-client'

// useAdminAction runs a change, reports its outcome and refreshes the listed queries.
export function useAdminAction(...keys: string[]) {
  return useMutation({
    mutationFn: async ({ run, done }: { run: () => Promise<unknown>; done?: string }) => {
      await run()
      return done
    },
    onSuccess: async (done) => {
      if (done) toast.success(done)
      await Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })))
    },
    onError: (error: Error) => toast.error(error.message),
  })
}

export const dateTime = (value: string) => new Date(value).toLocaleString()
export const money = (cents: number, currency = 'USD') => `${(cents / 100).toFixed(2)} ${currency}`
