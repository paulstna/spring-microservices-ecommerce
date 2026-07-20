import { ImageOffIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Price } from '@/components/shared/Price'
import { RatingStars } from '@/components/shared/RatingStars'
import { Badge } from '@/components/ui/badge'
import type { Product } from '@/types/product'

export function productPath(product: Product): string {
  return `/products/${product.slug ?? product.id}`
}

export function ProductCard({ product }: { product: Product }) {
  const { t } = useTranslation()
  const cover = product.imageUrl ?? product.images?.[0]

  return (
    <Link
      to={productPath(product)}
      className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring"
    >
      <div className="chamfer relative aspect-square overflow-hidden bg-muted">
        {cover ? (
          <img
            src={cover}
            alt={product.name}
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <ImageOffIcon className="size-8 text-muted-foreground/50" />
          </div>
        )}
        {product.featured && (
          <Badge className="absolute top-2 left-2 bg-primary/90 font-mono text-[10px] uppercase">
            {t('product.featuredBadge')}
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        {product.brand && (
          <span className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
            {product.brand}
          </span>
        )}
        <h3 className="line-clamp-2 text-sm font-medium group-hover:text-primary">
          {product.name}
        </h3>
        {(product.reviewCount ?? 0) > 0 && (
          <span className="flex items-center gap-1.5">
            <RatingStars rating={product.averageRating ?? 0} size={13} />
            <span className="font-mono text-xs text-muted-foreground">
              ({product.reviewCount})
            </span>
          </span>
        )}
        <div className="mt-auto pt-1">
          <Price amount={product.price} compareAt={product.compareAtPrice} size="md" />
        </div>
      </div>
    </Link>
  )
}
