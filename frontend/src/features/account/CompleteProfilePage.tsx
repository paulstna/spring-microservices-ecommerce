import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { useCreateProfile } from '@/api/profile'
import { useSession } from '@/auth/useSession'
import { ProfileForm } from './ProfileForm'

/**
 * First-login bootstrap: Keycloak knows the user but the user service has no
 * local profile yet (GET /profiles/me → 404). Prefill from the token claims.
 */
export function CompleteProfilePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useSession()
  const create = useCreateProfile()
  const claims = user?.profile
  const from = (location.state as { from?: string } | null)?.from
  const target = from && from !== '/account/complete-profile' ? from : '/'

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <div className="chamfer rounded-lg border border-border bg-card p-6">
        <h1 className="text-xl font-semibold">{t('account.completeProfileTitle')}</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">
          {t('account.completeProfileBody')}
        </p>
        <ProfileForm
          defaults={{
            email: (claims?.email as string | undefined) ?? '',
            username: (claims?.preferred_username as string | undefined) ?? '',
            firstName: (claims?.given_name as string | undefined) ?? '',
            lastName: (claims?.family_name as string | undefined) ?? '',
            phoneNumber: '',
            birthdate: '',
          }}
          submitLabel={t('common.confirm')}
          pending={create.isPending}
          onSubmit={(body) =>
            create.mutate(body, { onSuccess: () => navigate(target, { replace: true }) })
          }
        />
      </div>
    </div>
  )
}
