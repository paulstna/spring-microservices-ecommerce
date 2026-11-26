import { CheckCircle2Icon, ShoppingCartIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useProductStock } from '@/api/inventory'
import { useAddToCart, useCart } from '@/api/cart'
import { useSession } from '@/auth/useSession'
import { QuantityStepper } from '@/components/shared/QuantityStepper'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import type { Product } from '@/types/product'

export function AddToCartButton({ product }: { product: Product }) {
  const { t } = useTranslation()
  const session = useSession()
  const addToCart = useAddToCart()
  const { data: cart } = useCart(session.isAuthenticated)
  const [quantity, setQuantity] = useState(1)
  const [justAdded, setJustAdded] = useState(false)
  const { data: stock } = useProductStock(product.id, session.isAuthenticated)
  const available = stock?.availableStock ?? 0
  const outOfStock = session.isAuthenticated && stock !== undefined && available <= 0
  const inCart = cart?.items.find((it) => it.productId === product.id)?.quantity ?? 0

  useEffect(() => {
    if (!justAdded) return
    const id = window.setTimeout(() => setJustAdded(false), 6000)
    return () => window.clearTimeout(id)
  }, [justAdded])

  const handleAdd = () => {
    if (!session.isAuthenticated) {
      session.login()
      return
    }
    addToCart.mutate(
      { productId: product.id, productName: product.name, quantity, unitPrice: product.price },
      {
        onSuccess: () => {
          setJustAdded(true)
          setQuantity(1)
        },
      },
    )
  }

  if (!session.isAuthenticated) {
    return (
      <div className="flex flex-col gap-2">
        <Button size="lg" className="w-full" onClick={handleAdd}>
          <ShoppingCartIcon />
          {t('product.loginToBuy')}
        </Button>
        <p className="text-center text-xs text-muted-foreground">{t('product.loginToBuyHint')}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-stretch gap-3">
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          max={stock ? Math.max(1, available) : undefined}
          disabled={outOfStock}
          className="h-12 [&_button]:h-12"
        />
        <Button size="lg" className="flex-1" onClick={handleAdd} disabled={addToCart.isPending || outOfStock}>
          {addToCart.isPending ? <Spinner /> : <ShoppingCartIcon />}
          {outOfStock ? t('product.outOfStock') : t('product.addToCart')}
        </Button>
      </div>
      <div aria-live="polite" className="min-h-5 text-sm">
        {justAdded ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ok">
            <CheckCircle2Icon className="size-4" aria-hidden />
            <span className="font-medium">{t('product.addedToCart')}</span>
            <Link to="/cart" className="font-semibold text-foreground underline hover:no-underline">
              {t('product.goToCart')}
            </Link>
          </p>
        ) : inCart > 0 ? (
          <p className="text-muted-foreground">
            {t('product.alreadyInCart', { count: inCart })}{' '}
            <Link to="/cart" className="font-medium text-foreground underline hover:no-underline">
              {t('product.goToCart')}
            </Link>
          </p>
        ) : null}
      </div>
    </div>
  )
}
