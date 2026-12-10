import { useState, type SyntheticEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Muted, Panel } from '@/components/common'
import { Field } from '@/pages/admin/shared'
import { useAdminAction } from '@/pages/admin/utils'
import { api } from '@/lib/api'

const EMPTY = { email: '', first_name: '', last_name: '', password: '' }

const FIELDS = [
  { key: 'email', label: 'E-mail', type: 'email' },
  { key: 'first_name', label: 'First name', type: 'text' },
  { key: 'last_name', label: 'Last name', type: 'text' },
  { key: 'password', label: 'Temporary password', type: 'password' },
] as const

// NewManager creates the account of a manager (administrators only).
export function NewManager() {
  const [form, setForm] = useState(EMPTY)
  const action = useAdminAction('admin-users')
  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    action.mutate({ run: () => api.post('/admin/managers', form), done: 'Manager account created' }, { onSuccess: () => setForm(EMPTY) })
  }
  return (
    <Panel title="New manager">
      <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
        {FIELDS.map((f) => (
          <Field key={f.key} label={f.label}>
            <Input
              required
              type={f.type}
              autoComplete={f.type === 'password' ? 'new-password' : 'off'}
              value={form[f.key]}
              onChange={(e) => setForm((current) => ({ ...current, [f.key]: e.target.value }))}
            />
          </Field>
        ))}
        <div className="md:col-span-2">
          <Button type="submit" disabled={action.isPending}>
            Create manager
          </Button>
        </div>
      </form>
      <Muted>At least 8 characters with a digit and letters of both cases. The manager changes it at the first login.</Muted>
    </Panel>
  )
}
