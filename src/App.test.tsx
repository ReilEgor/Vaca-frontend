import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { login, register } from '@/lib/auth'
import { useAuthStore } from '@/store/auth.store'
import type { Role } from '@/types'

vi.mock('@/lib/auth', () => ({
  initAuth: () => Promise.resolve(),
  accessToken: () => Promise.resolve(undefined),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  changePassword: vi.fn(),
}))

// The pages ask the server for data; here only the routing and the access rules matter.
vi.mock('@/lib/api', () => ({
  api: { get: () => new Promise(() => {}), post: () => new Promise(() => {}) },
  query: () => '',
  ApiError: class extends Error {},
}))

const signIn = (role: Role) => useAuthStore.getState().setUser({ id: '1', email: 'a@vaca.test', name: 'Ann', role })

function open(path: string) {
  window.history.pushState({}, '', path)
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.getState().clearUser()
})

describe('navigation', () => {
  it('offers a guest to sign in or sign up', async () => {
    open('/')

    await userEvent.click(await screen.findByRole('button', { name: 'Login' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sign Up' }))

    expect(login).toHaveBeenCalled()
    expect(register).toHaveBeenCalled()
  })

  it('shows a user their profile without the management section', async () => {
    signIn('user')
    open('/')

    expect(await screen.findByRole('link', { name: /Ann/ })).toHaveAttribute('href', '/profile')
    expect(screen.queryByRole('link', { name: 'Management' })).not.toBeInTheDocument()
  })

  it.each<Role>(['manager', 'admin'])('shows the management section to a %s', async (role) => {
    signIn(role)
    open('/')

    expect(await screen.findByRole('link', { name: 'Management' })).toBeInTheDocument()
  })
})

describe('protected pages', () => {
  it.each(['/vacancies', '/compare', '/profile', '/admin'])('sends a guest from %s to the login page', async (path) => {
    open(path)

    await screen.findByRole('button', { name: 'Login' })
    expect(login).toHaveBeenCalled()
  })

  it('denies a user the management pages', async () => {
    signIn('user')
    open('/admin')

    expect(await screen.findByText('This section is for managers and administrators.')).toBeInTheDocument()
  })

  it('keeps the administrator sections from a manager', async () => {
    signIn('manager')
    open('/admin/users')

    expect(await screen.findByRole('link', { name: 'Scraper' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Billing' })).not.toBeInTheDocument()
  })

  it('shows the administrator every section', async () => {
    signIn('admin')
    open('/admin/users')

    expect(await screen.findByRole('link', { name: 'Billing' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Integrations' })).toBeInTheDocument()
  })
})
