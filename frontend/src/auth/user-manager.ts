import { UserManager, WebStorageStateStore, type User } from 'oidc-client-ts'
import { env, keycloakAuthority } from '@/config/env'

const baseSettings = {
  authority: keycloakAuthority,
  client_id: env.keycloakClientId,
  redirect_uri: `${window.location.origin}/auth/callback`,
  post_logout_redirect_uri: `${window.location.origin}/`,
  response_type: 'code',
  scope: 'openid profile email',
  automaticSilentRenew: true,
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
}

export const userManager = new UserManager(baseSettings)

/**
 * Keycloak's self-registration page lives at /registrations, which accepts the
 * same params as the authorization endpoint and returns a normal code. This
 * manager only differs in that endpoint; the callback is processed by the same
 * state store, so CallbackPage handles both flows.
 */
export const registrationManager = new UserManager({
  ...baseSettings,
  metadata: {
    issuer: keycloakAuthority,
    authorization_endpoint: `${keycloakAuthority}/protocol/openid-connect/registrations`,
    token_endpoint: `${keycloakAuthority}/protocol/openid-connect/token`,
    end_session_endpoint: `${keycloakAuthority}/protocol/openid-connect/logout`,
    jwks_uri: `${keycloakAuthority}/protocol/openid-connect/certs`,
    userinfo_endpoint: `${keycloakAuthority}/protocol/openid-connect/userinfo`,
  },
})

/** Roles live in the access token (realm_access.roles), not in the ID token. */
export function rolesFromUser(user: User | null | undefined): string[] {
  if (!user?.access_token) return []
  try {
    const payload = JSON.parse(atob(user.access_token.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/')))
    return (payload?.realm_access?.roles as string[] | undefined) ?? []
  } catch {
    return []
  }
}

export function isAdmin(user: User | null | undefined): boolean {
  return rolesFromUser(user).includes('ADMIN')
}

/**
 * Returns a currently-valid access token, renewing via the refresh token when
 * the stored one is expired or about to expire. Returns null when logged out.
 */
export async function getAccessToken(): Promise<string | null> {
  let user = await userManager.getUser()
  if (!user) return null
  const expiresSoon = user.expired || (user.expires_in !== undefined && user.expires_in < 10)
  if (expiresSoon) {
    user = await silentRenew()
  }
  return user?.access_token ?? null
}

/** Forces a refresh-token renewal; used to retry a request that got a 401. */
export async function silentRenew(): Promise<User | null> {
  try {
    return await userManager.signinSilent()
  } catch {
    return null
  }
}
