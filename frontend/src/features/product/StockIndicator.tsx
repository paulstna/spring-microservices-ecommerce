import { useTranslation } from 'react-i18next'
import { useProductStock } from '@/api/inventory'
import { useSession } from '@/auth/useSession'
import { cn } from '@/lib/utils'

/**
 * Live availability, only for logged-in users (the endpoint requires auth).
 * Anonymous visitors simply don't see it; the checkout saga is the source of
 * truth either way.
 */
export function StockIndicator({ productId }: { productId: string }) {
  const { t } = useTranslation()
  const { isAuthenticated } = useSession()
  const { data: stock } = useProductStock(productId, isAuthenticated)

  if (!isAuthenticated || stock === undefined) return null
  const available = stock?.availableStock ?? 0
  const out = available <= 0
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 font-mono text-xs',
        out ? 'text-destructive' : 'text-ok',
      )}
    >
      <span className={cn('size-1.5 rounded-full', out ? 'bg-destructive' : 'bg-ok')} aria-hidden />
      {out ? t('product.outOfStock') : t('product.inStock', { count: available })}
    </span>
  )
}
