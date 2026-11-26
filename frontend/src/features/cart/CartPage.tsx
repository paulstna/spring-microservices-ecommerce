import { ArrowRightIcon, ImageOffIcon, LockIcon, ShoppingCartIcon, Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useAddToCart, useCart, useClearCart, useRemoveCartItem, useUpdateCartItem } from '@/api/cart'
import { useProduct } from '@/api/products'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { QuantityStepper } from '@/components/shared/QuantityStepper'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/format'
import type { CartItem } from '@/types/cart'

function CartLine({ item }: { item: CartItem }) {
  const { t } = useTranslation()
  const updateItem = useUpdateCartItem()
  const removeItem = useRemoveCartItem()
  const addBack = useAddToCart()
  const { data: product } = useProduct(item.productId)
  const cover = product?.imageUrl ?? product?.images?.[0]
  const href = `/products/${product?.slug ?? item.productId}`

  const remove = () => {
    removeItem.mutate(item.productId, {
      onSuccess: () =>
        toast(t('cart.itemRemovedNamed', { name: item.productName }), {
          action: {
            label: t('common.undo'),
            onClick: () =>
              addBack.mutate({
                productId: item.productId,
                productName: item.productName,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
              }),
          },
        }),
    })
  }

  return (
    <li className="flex gap-4 py-5 first:pt-0 last:pb-0">
      <Link
        to={href}
        className="size-24 shrink-0 overflow-hidden rounded-lg border border-border bg-muted sm:size-28"
        tabIndex={-1}
        aria-hidden
      >
        {cover ? (
          <img src={cover} alt="" className="size-full object-cover" loading="lazy" />
        ) : (
          <span className="flex size-full items-center justify-center">
            <ImageOffIcon className="size-6 text-muted-foreground/50" />
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          {product?.brand && <span className="text-xs text-muted-foreground">{product.brand}</span>}
          <Link to={href} className="line-clamp-2 text-[0.9375rem] font-medium hover:underline">
            {item.productName}
          </Link>
          <span className="text-sm text-muted-foreground tabular">
            {formatCurrency(item.unitPrice)} {t('cart.each')}
          </span>
          <div className="mt-2 flex items-center gap-3">
            <QuantityStepper
              size="sm"
              value={item.quantity}
              min={1}
              removeAtMin
              onChange={(quantity) =>
                quantity < 1 ? remove() : updateItem.mutate({ productId: item.productId, quantity })
              }
            />
            <button
              type="button"
              onClick={remove}
              className="flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-sm text-muted-foreground hover:text-destructive"
            >
              <Trash2Icon className="size-4" aria-hidden />
              {t('cart.remove')}
            </button>
          </div>
        </div>
        <span className="text-base font-semibold tabular sm:text-right">{formatCurrency(item.subtotal)}</span>
      </div>
    </li>
  )
}

export function CartPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: cart, isLoading } = useCart()
  const clearCart = useClearCart()

  if (isLoading) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]" aria-busy>
        <div className="flex flex-col gap-4">
          <div className="h-8 w-40 animate-pulse rounded bg-muted" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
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
          <>
            <Button asChild>
              <Link to="/products">{t('cart.emptyCta')}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/orders">{t('nav.orders')}</Link>
            </Button>
          </>
        }
      />
    )
  }

  const units = cart.items.reduce((sum, it) => sum + it.quantity, 0)

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
      <section className="flex flex-col gap-4" aria-labelledby="cart-title">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 id="cart-title" className="text-2xl font-bold">
            {t('cart.title')}{' '}
            <span className="text-base font-normal text-muted-foreground">
              ({t('cart.units', { count: units })})
            </span>
          </h1>
          <ConfirmDialog
            trigger={
              <button type="button" className="cursor-pointer text-sm text-muted-foreground underline hover:text-foreground">
                {t('cart.clear')}
              </button>
            }
            title={t('cart.clearConfirmTitle')}
            body={t('cart.clearConfirmBody')}
            confirmLabel={t('cart.clear')}
            destructive
            onConfirm={() => clearCart.mutate()}
          />
        </div>
        <ul className="rounded-xl border border-border bg-card p-5 [&>li+li]:border-t [&>li+li]:border-border">
          {cart.items.map((item) => (
            <CartLine key={item.productId} item={item} />
          ))}
        </ul>
        <Link to="/products" className="w-fit text-sm font-semibold underline-offset-4 hover:underline">
          ← {t('checkout.backToCatalog')}
        </Link>
      </section>

      <aside className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-36" aria-labelledby="summary-title">
        <h2 id="summary-title" className="text-lg font-semibold">
          {t('checkout.orderSummary')}
        </h2>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t('cart.subtotalUnits', { count: units })}</dt>
            <dd className="tabular">{formatCurrency(cart.totalAmount)}</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-border pt-3">
            <dt className="text-base font-semibold">{t('cart.total')}</dt>
            <dd className="text-2xl font-bold tracking-tight tabular">{formatCurrency(cart.totalAmount)}</dd>
          </div>
        </dl>
        <Button size="lg" className="w-full" onClick={() => navigate('/checkout')}>
          {t('cart.checkout')}
          <ArrowRightIcon />
        </Button>
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <LockIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {t('cart.stockNote')}
        </p>
      </aside>
    </div>
  )
}
