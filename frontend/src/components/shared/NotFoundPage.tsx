import { CompassIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { EmptyState } from './EmptyState'

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <EmptyState
      icon={CompassIcon}
      title={t('common.notFound')}
      body={t('common.notFoundBody')}
      action={
        <Button asChild>
          <Link to="/">{t('common.goHome')}</Link>
        </Button>
      }
    />
  )
}
