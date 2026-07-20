import { ArrowRightIcon, ShoppingCartIcon, Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useCart, useClearCart, useRemoveCartItem, useUpdateCartItem } from '@/api/cart'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { QuantityStepper } from '@/components/shared/QuantityStepper'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/format'
import type { CartItem } from '@/types/cart'

function CartLine({ item }: { item: CartItem }) {
  const { t } = useTranslation()
  const updateItem = useUpdateCartItem()
  const removeItem = useRemoveCartItem()

  return (
    <div className="flex items-center gap-4 py-4">
      <div className="min-w-0 flex-1">
        <Link to={`/products/${item.productId}`} className="line-clamp-2 text-sm font-medium hover:text-primary">
          {item.productName}
        </Link>
        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
          {t('cart.unitPrice')}: {formatCurrency(item.unitPrice)}
        </p>
      </div>
      <QuantityStepper
        value={item.quantity}
        onChange={(quantity) => updateItem.mutate({ productId: item.productId, quantity })}
        min={0}
      />
      <span className="w-24 text-right font-mono text-sm font-semibold text-deal">
        {formatCurrency(item.subtotal)}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t('cart.remove')}
        className="text-muted-foreground hover:text-destructive"
        onClick={() => removeItem.mutate(item.productId)}
      >
        <Trash2Icon className="size-4" />
      </Button>
    </div>
  )
}

export function CartPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: cart, isLoading } = useCart()
  const clearCart = useClearCart()

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    )
  }

  if (!cart || cart.items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCartIcon}
        title={t('cart.empty')}
        body={t('cart.emptyBody')}
        action={
          <Button asChild>
            <Link to="/products">{t('cart.emptyCta')}</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t('cart.title')}</h1>
        <ConfirmDialog
          trigger={
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              {t('cart.clear')}
            </Button>
          }
          title={t('cart.clearConfirmTitle')}
          body={t('cart.clearConfirmBody')}
          destructive
          onConfirm={() => clearCart.mutate()}
        />
      </div>

      <div className="rounded-lg border border-border bg-card px-4 divide-y divide-border">
        {cart.items.map((item) => (
          <CartLine key={item.productId} item={item} />
        ))}
      </div>

      <div className="flex flex-col items-end gap-3">
        <div className="flex items-baseline gap-4">
          <span className="text-sm text-muted-foreground">{t('cart.total')}</span>
          <span className="font-mono text-2xl font-bold text-deal">
            {formatCurrency(cart.totalAmount)}
          </span>
        </div>
        <Separator />
        <Button size="lg" className="chamfer-sm rounded-none px-10" onClick={() => navigate('/checkout')}>
          {t('cart.checkout')}
          <ArrowRightIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}
