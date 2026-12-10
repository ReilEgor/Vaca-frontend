import Keycloak from 'keycloak-js'
import { useAuthStore } from '@/store/auth.store'

// Registration, login and password reset are the Keycloak pages of the realm (single sign-on).
export const keycloak = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL ?? 'http://localhost:8081',
  realm: import.meta.env.VITE_KEYCLOAK_REALM ?? 'vaca_realm',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT ?? 'vaca_frontend',
})

let initialization: Promise<void> | undefined

function syncUser() {
  const token = keycloak.tokenParsed
  if (!keycloak.authenticated || !token) {
    useAuthStore.getState().clearUser()
    return
  }
  const roles = (token.realm_access?.roles ?? []) as string[]
  const role = (['admin', 'manager'] as const).find((r) => roles.includes(r)) ?? 'user'
  useAuthStore.getState().setUser({
    id: token.sub ?? '',
    email: (token.email as string) ?? '',
    name: (token.name as string) || (token.preferred_username as string) || '',
    role,
  })
}

// initAuth runs once, also under React StrictMode. A failure (Keycloak down) leaves the visitor a guest.
export function initAuth(): Promise<void> {
  initialization ??= keycloak
    .init({ onLoad: 'check-sso', pkceMethod: 'S256', checkLoginIframe: false })
    .then(syncUser)
    .catch(() => syncUser())
  return initialization
}

export async function accessToken(): Promise<string | undefined> {
  if (!keycloak.authenticated) return undefined
  try {
    await keycloak.updateToken(30)
  } catch {
    // The session ended, e.g. after inactivity: ask to sign in again.
    await keycloak.login()
  }
  return keycloak.token
}

export const login = () => keycloak.login()
export const register = () => keycloak.register()
export const logout = () => keycloak.logout({ redirectUri: window.location.origin })
export const changePassword = () => keycloak.login({ action: 'UPDATE_PASSWORD' })
