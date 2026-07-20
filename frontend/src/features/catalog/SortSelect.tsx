import { useTranslation } from 'react-i18next'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const RELEVANCE = 'relevance'

const SORT_OPTIONS = [
  { value: RELEVANCE, labelKey: 'catalog.sortRelevance' },
  { value: 'price,asc', labelKey: 'catalog.sortPriceAsc' },
  { value: 'price,desc', labelKey: 'catalog.sortPriceDesc' },
  { value: 'createdAt,desc', labelKey: 'catalog.sortNewest' },
  { value: 'averageRating,desc', labelKey: 'catalog.sortRating' },
  { value: 'name,asc', labelKey: 'catalog.sortName' },
]

interface SortSelectProps {
  value: string | undefined
  onChange: (sort: string | undefined) => void
}

export function SortSelect({ value, onChange }: SortSelectProps) {
  const { t } = useTranslation()
  return (
    <Select
      value={value ?? RELEVANCE}
      onValueChange={(v) => onChange(v === RELEVANCE ? undefined : v)}
    >
      <SelectTrigger className="w-48" aria-label={t('catalog.sort')}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SORT_OPTIONS.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {t(opt.labelKey)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
