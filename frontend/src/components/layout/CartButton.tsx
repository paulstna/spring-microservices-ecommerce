import { ShoppingCartIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useCart } from '@/api/cart'
import { useSession } from '@/auth/useSession'
import { Button } from '@/components/ui/button'

export function CartButton() {
  const { t } = useTranslation()
  const { isAuthenticated } = useSession()
  const { data: cart } = useCart(isAuthenticated)
  const count = cart?.items.reduce((sum, it) => sum + it.quantity, 0) ?? 0

  return (
    <Button asChild variant="ghost" size="icon" className="relative" aria-label={t('nav.cart')}>
      <Link to="/cart">
        <ShoppingCartIcon className="size-5" />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex size-4.5 items-center justify-center rounded-full bg-primary font-mono text-[10px] font-semibold text-primary-foreground">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </Link>
    </Button>
  )
}
