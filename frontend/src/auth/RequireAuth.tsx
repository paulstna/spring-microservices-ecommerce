import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from 'react-oidc-context'
import { Navigate, useLocation } from 'react-router-dom'
import { useProfile } from '@/api/profile'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'

/**
 * Gates a route behind login. Also bootstraps the local user profile: the
 * backend has no auto-provisioning, so a 404 on GET /profiles/me (surfaced as
 * `null`) redirects to the complete-profile screen.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const location = useLocation()
  const { t } = useTranslation()
  const profile = useProfile(auth.isAuthenticated)

  useEffect(() => {
    if (!auth.isLoading && !auth.isAuthenticated && !auth.activeNavigator && !auth.error) {
      void auth.signinRedirect({ state: location.pathname + location.search })
    }
  }, [auth, location])

  if (auth.isLoading || !auth.isAuthenticated) {
    return <FullPageSpinner label={t('auth.loginToContinue')} />
  }
  if (profile.isLoading) {
    return <FullPageSpinner />
  }
  const atCompleteProfile = location.pathname === '/account/complete-profile'
  if (profile.data === null && !atCompleteProfile) {
    // remember where the user was headed so we can send them back afterwards
    return (
      <Navigate
        to="/account/complete-profile"
        state={{ from: location.pathname + location.search }}
        replace
      />
    )
  }
  if (profile.data !== null && atCompleteProfile) {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from && from !== '/account/complete-profile' ? from : '/'} replace />
  }
  return children
}
