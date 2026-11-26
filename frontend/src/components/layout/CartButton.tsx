import { ShoppingCartIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useCart } from '@/api/cart'
import { useSession } from '@/auth/useSession'
import { formatCurrency } from '@/lib/format'

export function CartButton() {
  const { t } = useTranslation()
  const { isAuthenticated } = useSession()
  const { data: cart } = useCart(isAuthenticated)
  const count = cart?.items.reduce((sum, it) => sum + it.quantity, 0) ?? 0

  return (
    <Link
      to="/cart"
      className="flex h-10 items-center gap-3 rounded-lg px-2.5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
      aria-label={t('nav.cartWithCount', { count })}
    >
      <span className="relative">
        <ShoppingCartIcon className="size-[22px]" strokeWidth={1.75} />
        {count > 0 && (
          <span className="absolute -top-2 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold text-brand-foreground tabular ring-2 ring-card">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </span>
      <span className="hidden flex-col leading-tight lg:flex">
        <span className="text-xs text-muted-foreground">{t('nav.cart')}</span>
        <span className="text-sm font-semibold tabular">
          {cart && count > 0 ? formatCurrency(cart.totalAmount) : t('nav.cartEmptyShort')}
        </span>
      </span>
    </Link>
  )
}
