import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/store/auth.store'

const keycloak = vi.hoisted(() => ({
  authenticated: false,
  token: undefined as string | undefined,
  tokenParsed: undefined as Record<string, unknown> | undefined,
  init: vi.fn(),
  login: vi.fn(),
  updateToken: vi.fn(),
}))

vi.mock('keycloak-js', () => ({
  default: function Keycloak() {
    return keycloak
  },
}))

// initAuth runs once per page, so every test loads the module again.
async function loadAuth() {
  vi.resetModules()
  const auth = await import('@/lib/auth')
  const store = (await import('@/store/auth.store')).useAuthStore
  return { ...auth, store }
}

const signedIn = (roles: string[]) => {
  keycloak.authenticated = true
  keycloak.token = 'abc'
  keycloak.tokenParsed = { sub: '42', email: 'a@vaca.test', name: 'Ann', realm_access: { roles } }
}

beforeEach(() => {
  vi.resetAllMocks()
  Object.assign(keycloak, { authenticated: false, token: undefined, tokenParsed: undefined })
  keycloak.init.mockResolvedValue(true)
  useAuthStore.getState().clearUser()
})

describe('initAuth', () => {
  it.each([
    [['admin', 'manager'], 'admin'],
    [['manager'], 'manager'],
    [['offline_access'], 'user'],
  ])('takes the role from the token roles %j', async (roles, role) => {
    signedIn(roles)
    const { initAuth, store } = await loadAuth()

    await initAuth()
    expect(store.getState().user).toEqual({ id: '42', email: 'a@vaca.test', name: 'Ann', role })
  })

  it('leaves the visitor a guest when Keycloak is down', async () => {
    keycloak.init.mockRejectedValue(new Error('down'))
    const { initAuth, store } = await loadAuth()

    await initAuth()
    expect(store.getState().user).toBeNull()
  })

  it('initializes Keycloak once', async () => {
    const { initAuth } = await loadAuth()

    await Promise.all([initAuth(), initAuth()])
    expect(keycloak.init).toHaveBeenCalledTimes(1)
  })
})

describe('accessToken', () => {
  it('returns nothing for a guest', async () => {
    const { accessToken } = await loadAuth()

    await expect(accessToken()).resolves.toBeUndefined()
    expect(keycloak.updateToken).not.toHaveBeenCalled()
  })

  it('refreshes the token before returning it', async () => {
    signedIn([])
    const { accessToken } = await loadAuth()

    await expect(accessToken()).resolves.toBe('abc')
    expect(keycloak.updateToken).toHaveBeenCalledWith(30)
  })

  it('asks to sign in again when the session ended', async () => {
    signedIn([])
    keycloak.updateToken.mockRejectedValue(new Error('expired'))
    const { accessToken } = await loadAuth()

    await accessToken()
    expect(keycloak.login).toHaveBeenCalled()
  })
})
