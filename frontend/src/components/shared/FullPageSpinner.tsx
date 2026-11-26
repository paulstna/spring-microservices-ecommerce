import { useTranslation } from 'react-i18next'
import { Spinner } from '@/components/ui/spinner'

export function FullPageSpinner({ label }: { label?: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3" role="status">
      <Spinner className="size-7 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{label ?? t('common.loading')}</p>
    </div>
  )
}
