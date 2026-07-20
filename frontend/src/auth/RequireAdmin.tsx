import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ShieldAlertIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from 'react-oidc-context'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/EmptyState'
import { isAdmin } from './user-manager'
import { RequireAuth } from './RequireAuth'

function AdminGate({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const { t } = useTranslation()
  if (!isAdmin(auth.user)) {
    return (
      <EmptyState
        icon={ShieldAlertIcon}
        title={t('auth.forbiddenTitle')}
        body={t('auth.forbiddenBody')}
        action={
          <Button asChild variant="outline">
            <Link to="/">{t('common.goHome')}</Link>
          </Button>
        }
      />
    )
  }
  return children
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AdminGate>{children}</AdminGate>
    </RequireAuth>
  )
}
