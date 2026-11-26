import { useTranslation } from 'react-i18next'
import { formatCurrency } from '@/lib/format'
import { discountPercent } from '@/lib/labels'
import { cn } from '@/lib/utils'

interface PriceProps {
  amount: number
  compareAt?: number | null
  currency?: string
  className?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /** Show the "-12 %" tag next to a discounted price */
  showDiscount?: boolean
}

const sizes = {
  sm: 'text-sm font-semibold',
  md: 'text-lg font-semibold',
  lg: 'text-2xl font-bold',
  xl: 'text-[2rem] leading-none font-bold',
}

/** Prices read in ink, tabular; a discount is a struck previous price plus a brand tag. */
export function Price({
  amount,
  compareAt,
  currency = 'USD',
  className,
  size = 'md',
  showDiscount = false,
}: PriceProps) {
  const { t } = useTranslation()
  const pct = discountPercent(amount, compareAt)
  return (
    <span className={cn('inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular', className)}>
      <span className={cn('tracking-tight text-foreground', sizes[size])}>
        {formatCurrency(amount, currency)}
      </span>
      {pct != null && (
        <>
          <span className="text-xs text-muted-foreground line-through">
            <span className="sr-only">{t('product.previousPrice')} </span>
            {formatCurrency(compareAt!, currency)}
          </span>
          {showDiscount && (
            <span className="self-center rounded-sm bg-brand px-1.5 py-0.5 text-[11px] leading-none font-bold text-brand-foreground">
              −{pct} %
            </span>
          )}
        </>
      )}
    </span>
  )
}
