import { useTranslation } from 'react-i18next'
import { useDeleteProfile, useProfile, useUpdateProfile } from '@/api/profile'
import { useSession } from '@/auth/useSession'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ProfileForm } from './ProfileForm'

export function ProfilePage() {
  const { t } = useTranslation()
  const session = useSession()
  const { data: profile, isLoading } = useProfile()
  const update = useUpdateProfile()
  const deleteProfile = useDeleteProfile()

  if (isLoading || !profile) return <FullPageSpinner />

  return (
    <div className="flex flex-col gap-8">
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

      <Separator />

      <div>
        <ConfirmDialog
          trigger={
            <Button variant="outline" className="text-destructive">
              {t('account.deleteAccount')}
            </Button>
          }
          title={t('account.deleteAccountConfirmTitle')}
          body={t('account.deleteAccountConfirmBody')}
          destructive
          onConfirm={() =>
            deleteProfile.mutate(undefined, { onSuccess: () => session.logout() })
          }
        />
      </div>
    </div>
  )
}
