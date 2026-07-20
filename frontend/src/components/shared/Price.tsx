import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface PriceProps {
  amount: number
  compareAt?: number | null
  currency?: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

/** Prices are always mono + amber: the scannable "commerce value" treatment. */
export function Price({ amount, compareAt, currency = 'USD', className, size = 'md' }: PriceProps) {
  const sizes = { sm: 'text-sm', md: 'text-lg', lg: 'text-2xl' }
  return (
    <span className={cn('inline-flex items-baseline gap-2 font-mono', className)}>
      <span className={cn('font-semibold text-deal', sizes[size])}>
        {formatCurrency(amount, currency)}
      </span>
      {compareAt != null && compareAt > amount && (
        <span className="text-muted-foreground text-xs line-through">
          {formatCurrency(compareAt, currency)}
        </span>
      )}
    </span>
  )
}
