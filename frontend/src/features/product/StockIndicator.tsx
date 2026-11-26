import { useTranslation } from 'react-i18next'
import { useProductStock } from '@/api/inventory'
import { useSession } from '@/auth/useSession'
import { cn } from '@/lib/utils'

/** Matches the back-office "low stock" threshold. */
const LOW_STOCK = 5

/**
 * Live availability. The endpoint requires a session, so anonymous visitors
 * are told how to see it instead of being shown nothing; the checkout saga is
 * the source of truth either way.
 */
export function StockIndicator({ productId }: { productId: string }) {
  const { t } = useTranslation()
  const session = useSession()
  const { data: stock, isLoading } = useProductStock(productId, session.isAuthenticated)

  if (!session.isAuthenticated) {
    return (
      <p className="text-sm text-muted-foreground">
        <button
          type="button"
          onClick={() => session.login()}
          className="cursor-pointer font-medium text-foreground underline hover:no-underline"
        >
          {t('nav.login')}
        </button>{' '}
        {t('product.loginForStock')}
      </p>
    )
  }
  if (isLoading || stock === undefined) {
    return <div className="h-5 w-32 animate-pulse rounded bg-muted" aria-hidden />
  }
  const available = stock?.availableStock ?? 0
  const tone = available <= 0 ? 'out' : available <= LOW_STOCK ? 'low' : 'ok'
  return (
    <p
      className={cn(
        'flex items-center gap-2 text-sm font-medium',
        tone === 'out' && 'text-destructive',
        tone === 'low' && 'text-warn',
        tone === 'ok' && 'text-ok',
      )}
    >
      <span
        className={cn(
          'size-2 rounded-full',
          tone === 'out' && 'bg-destructive',
          tone === 'low' && 'bg-warn',
          tone === 'ok' && 'bg-ok',
        )}
        aria-hidden
      />
      {tone === 'out'
        ? t('product.outOfStock')
        : tone === 'low'
          ? t('product.lowStock', { count: available })
          : t('product.inStock', { count: available })}
    </p>
  )
}
