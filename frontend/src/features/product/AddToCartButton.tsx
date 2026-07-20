import { ShoppingCartIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useProductStock } from '@/api/inventory'
import { useAddToCart } from '@/api/cart'
import { useSession } from '@/auth/useSession'
import { QuantityStepper } from '@/components/shared/QuantityStepper'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import type { Product } from '@/types/product'

export function AddToCartButton({ product }: { product: Product }) {
  const { t } = useTranslation()
  const session = useSession()
  const addToCart = useAddToCart()
  const [quantity, setQuantity] = useState(1)
  const { data: stock } = useProductStock(product.id, session.isAuthenticated)
  const outOfStock = session.isAuthenticated && stock !== undefined && (stock?.availableStock ?? 0) <= 0

  const handleAdd = () => {
    if (!session.isAuthenticated) {
      session.login()
      return
    }
    addToCart.mutate({
      productId: product.id,
      productName: product.name,
      quantity,
      unitPrice: product.price,
    })
  }

  return (
    <div className="flex items-center gap-3">
      <QuantityStepper
        value={quantity}
        onChange={setQuantity}
        max={stock?.availableStock ?? undefined}
        disabled={outOfStock}
      />
      <Button
        size="lg"
        className="chamfer-sm flex-1 rounded-none sm:flex-none sm:px-10"
        onClick={handleAdd}
        disabled={addToCart.isPending || outOfStock}
      >
        {addToCart.isPending ? <Spinner className="size-4" /> : <ShoppingCartIcon className="size-4" />}
        {outOfStock ? t('product.outOfStock') : t('product.addToCart')}
      </Button>
    </div>
  )
}
