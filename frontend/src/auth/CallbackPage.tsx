import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from 'react-oidc-context'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'

/** Landing route for the OIDC redirect; sends the user back where they were. */
export function CallbackPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()

  useEffect(() => {
    if (!auth.isLoading && auth.isAuthenticated) {
      const target = typeof auth.user?.state === 'string' && auth.user.state ? auth.user.state : '/'
      navigate(target, { replace: true })
    }
  }, [auth.isLoading, auth.isAuthenticated, auth.user, navigate])

  if (auth.error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-sm text-muted-foreground">{auth.error.message}</p>
        <Button onClick={() => navigate('/', { replace: true })}>{t('common.goHome')}</Button>
      </div>
    )
  }
  return <FullPageSpinner label={t('auth.callbackLoading')} />
}
