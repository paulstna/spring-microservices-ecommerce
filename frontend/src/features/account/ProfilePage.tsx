import { useTranslation } from 'react-i18next'
import { useDeleteProfile, useProfile, useUpdateProfile } from '@/api/profile'
import { useSession } from '@/auth/useSession'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { Button } from '@/components/ui/button'
import { ProfileForm } from './ProfileForm'

export function ProfilePage() {
  const { t } = useTranslation()
  const session = useSession()
  const { data: profile, isLoading } = useProfile()
  const update = useUpdateProfile()
  const deleteProfile = useDeleteProfile()

  if (isLoading || !profile) return <FullPageSpinner />

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-xl border border-border bg-card p-5 sm:p-6" aria-labelledby="profile-h">
        <h2 id="profile-h" className="text-lg font-semibold">
          {t('account.personalData')}
        </h2>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">{t('account.personalDataBody')}</p>
        <ProfileForm
          defaults={{
            email: profile.email,
            username: profile.username ?? '',
            firstName: profile.firstName ?? '',
            lastName: profile.lastName ?? '',
            phoneNumber: profile.phoneNumber ?? '',
            birthdate: profile.birthdate ?? '',
          }}
          submitLabel={t('common.save')}
          pending={update.isPending}
          onSubmit={(body) => update.mutate(body)}
        />
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-destructive/25 bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold">{t('account.deleteAccount')}</h2>
          <p className="text-sm text-muted-foreground">{t('account.deleteAccountHint')}</p>
        </div>
        <ConfirmDialog
          trigger={
            <Button variant="outline" className="shrink-0 border-destructive/40 text-destructive hover:bg-destructive/8 hover:text-destructive">
              {t('account.deleteAccount')}
            </Button>
          }
          title={t('account.deleteAccountConfirmTitle')}
          body={t('account.deleteAccountConfirmBody')}
          confirmLabel={t('account.deleteAccount')}
          destructive
          onConfirm={() => deleteProfile.mutate(undefined, { onSuccess: () => session.logout() })}
        />
      </section>
    </div>
  )
}
