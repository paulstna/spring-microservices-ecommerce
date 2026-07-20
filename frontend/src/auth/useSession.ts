import { useAuth } from 'react-oidc-context'
import { useLocation } from 'react-router-dom'
import { isAdmin, registrationManager } from './user-manager'

/** App-facing view of the OIDC session. */
export function useSession() {
  const auth = useAuth()
  const location = useLocation()
  const returnTo = location.pathname + location.search

  return {
    isLoading: auth.isLoading,
    isAuthenticated: auth.isAuthenticated,
    user: auth.user ?? null,
    admin: isAdmin(auth.user),
    displayName:
      (auth.user?.profile.preferred_username as string | undefined) ??
      (auth.user?.profile.email as string | undefined) ??
      '',
    login: (state?: string) => void auth.signinRedirect({ state: state ?? returnTo }),
    register: () => void registrationManager.signinRedirect({ state: returnTo }),
    logout: () => void auth.signoutRedirect(),
  }
}
