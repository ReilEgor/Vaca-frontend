import { useQuery } from '@tanstack/react-query'
import { Muted, Panel, QueryState } from '@/components/common'
import { Table } from '@/pages/admin/shared'
import { dateTime } from '@/pages/admin/utils'
import { api } from '@/lib/api'
import type { ServiceStatus } from '@/types/admin'

const REFRESH_MS = 10000

export function SystemSection() {
  const services = useQuery({
    queryKey: ['admin-services'],
    queryFn: () => api.get<{ items: ServiceStatus[] | null }>('/notifications/admin/services'),
    refetchInterval: REFRESH_MS,
  })
  return (
    <Panel title="Services">
      <QueryState loading={services.isLoading} error={services.error} />
      {services.data && (
        <Table
          empty="No checks yet."
          head={['Service', 'State', 'Since', 'Last check', 'Error']}
          rows={(services.data.items ?? []).map((s) => [
            s.name,
            <span key="state" className={s.healthy ? 'font-bold text-success' : 'font-bold text-destructive'}>{s.healthy ? 'up' : 'down'}</span>,
            dateTime(s.since),
            dateTime(s.checked_at),
            s.error ?? '—',
          ])}
        />
      )}
      <Muted>
        Administrators with Telegram connected get a message when a service goes down and when it comes back. The check itself runs
        in the notification service, so it cannot report its own failure.
      </Muted>
    </Panel>
  )
}
