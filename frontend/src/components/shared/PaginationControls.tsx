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
  return (
    <div className="flex items-center justify-center gap-4 py-4">
      <Button
        variant="outline"
        size="sm"
        disabled={page.page <= 0}
        onClick={() => onPageChange(page.page - 1)}
      >
        <ChevronLeftIcon className="size-4" />
        {t('common.previous')}
      </Button>
      <span className="font-mono text-sm text-muted-foreground">
        {t('common.pageOf', { page: page.page + 1, total: page.totalPages })}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={!page.hasNext}
        onClick={() => onPageChange(page.page + 1)}
      >
        {t('common.next')}
        <ChevronRightIcon className="size-4" />
      </Button>
    </div>
  )
}
