import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { PageResponse } from '@/types/api'

interface PaginationControlsProps {
  page: PageResponse<unknown> | undefined
  onPageChange: (page: number) => void
}

export function PaginationControls({ page, onPageChange }: PaginationControlsProps) {
  const { t } = useTranslation()
  if (!page || page.totalPages <= 1) return null
  const go = (p: number) => {
    onPageChange(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <nav className="flex items-center justify-center gap-3 py-6" aria-label={t('common.pagination')}>
      <Button variant="outline" size="sm" disabled={page.page <= 0} onClick={() => go(page.page - 1)}>
        <ChevronLeftIcon />
        {t('common.previous')}
      </Button>
      <span className="text-sm text-muted-foreground tabular" aria-current="page">
        {t('common.pageOf', { page: page.page + 1, total: page.totalPages })}
      </span>
      <Button variant="outline" size="sm" disabled={!page.hasNext} onClick={() => go(page.page + 1)}>
        {t('common.next')}
        <ChevronRightIcon />
      </Button>
    </nav>
  )
}
