import { useState, type SyntheticEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Panel, QueryState, Select } from '@/components/common'
import { Field } from '@/pages/admin/shared'
import { useAdminAction } from '@/pages/admin/utils'
import { api } from '@/lib/api'
import type { ChannelSettings, GatewaySettings } from '@/types/admin'

const SOURCE_TEXT: Record<ChannelSettings['token_source'], string> = {
  settings: 'A bot token saved here is used.',
  environment: 'The bot token of the server configuration is used.',
  '': 'There is no bot token: messages are only written to the log.',
}

function TelegramForm({ settings }: Readonly<{ settings: ChannelSettings }>) {
  const [form, setForm] = useState({ ...settings, telegram_token: '' })
  const action = useAdminAction('admin-channels')
  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    action.mutate(
      { run: () => api.put('/notifications/admin/channels', form), done: 'Channel settings saved' },
      { onSuccess: () => setForm((f) => ({ ...f, telegram_token: '' })) },
    )
  }
  const number = (key: 'per_user_hourly_limit' | 'max_attempts') => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: Number(e.target.value) }))
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.telegram_enabled} onChange={(e) => setForm((f) => ({ ...f, telegram_enabled: e.target.checked }))} />
        <span>Deliver notifications through Telegram</span>
      </label>
      <Muted>While it is off, messages wait in the queue.</Muted>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Messages per user per hour (0 — default)">
          <Input type="number" min={0} max={1000} value={form.per_user_hourly_limit} onChange={number('per_user_hourly_limit')} />
        </Field>
        <Field label="Delivery attempts (0 — default)">
          <Input type="number" min={0} max={20} value={form.max_attempts} onChange={number('max_attempts')} />
        </Field>
      </div>
      <Field label="New bot token">
        <Input
          type="password"
          autoComplete="off"
          placeholder="leave empty to keep the current one"
          value={form.telegram_token}
          onChange={(e) => setForm((f) => ({ ...f, telegram_token: e.target.value }))}
        />
      </Field>
      <Muted>{SOURCE_TEXT[settings.token_source]}</Muted>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={action.isPending}>
          Save channel
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => action.mutate({ run: () => api.post('/notifications/admin/channels/test'), done: 'Test message sent' })}
        >
          Send me a test message
        </Button>
      </div>
    </form>
  )
}

function GatewayForm({ settings }: Readonly<{ settings: GatewaySettings }>) {
  const [form, setForm] = useState({ ...settings, secret_key: '' })
  const action = useAdminAction('admin-gateway')
  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    action.mutate(
      { run: () => api.put('/billing/admin/gateway', form), done: 'Gateway settings saved' },
      { onSuccess: () => setForm((f) => ({ ...f, secret_key: '' })) },
    )
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.enabled} onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))} />
        <span>Accept payments</span>
      </label>
      <Muted>While it is off, no new charges are made; refunds still work.</Muted>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Provider">
          <Select value={form.provider} onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}>
            <option value="sandbox">Sandbox (no money is moved)</option>
            <option value="liqpay">LiqPay</option>
          </Select>
        </Field>
        <Field label={form.provider === 'liqpay' ? 'Public key' : 'Merchant ID'}>
          <Input value={form.merchant_id} onChange={(e) => setForm((f) => ({ ...f, merchant_id: e.target.value }))} />
        </Field>
      </div>
      <Field label={form.provider === 'liqpay' ? 'New private key' : 'New secret key'}>
        <Input
          type="password"
          autoComplete="off"
          placeholder={settings.secret_set ? 'a key is saved; leave empty to keep it' : 'not set'}
          value={form.secret_key}
          onChange={(e) => setForm((f) => ({ ...f, secret_key: e.target.value }))}
        />
      </Field>
      {form.provider === 'liqpay' && <Muted>Test keys of LiqPay start with sandbox_ and move no money.</Muted>}
      <Button type="submit" disabled={action.isPending}>
        Save gateway
      </Button>
    </form>
  )
}

export function IntegrationsSection() {
  const channels = useQuery({ queryKey: ['admin-channels'], queryFn: () => api.get<ChannelSettings>('/notifications/admin/channels') })
  const gateway = useQuery({ queryKey: ['admin-gateway'], queryFn: () => api.get<GatewaySettings>('/billing/admin/gateway') })
  return (
    <>
      <Panel title="Telegram">
        <QueryState loading={channels.isLoading} error={channels.error} />
        {channels.data && <TelegramForm key={JSON.stringify(channels.data)} settings={channels.data} />}
      </Panel>
      <Panel title="Payment gateway">
        <QueryState loading={gateway.isLoading} error={gateway.error} />
        {gateway.data && <GatewayForm key={JSON.stringify(gateway.data)} settings={gateway.data} />}
      </Panel>
      <Muted>Secrets are stored encrypted and are never shown again.</Muted>
    </>
  )
}
