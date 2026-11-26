import { ImageOffIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Price } from '@/components/shared/Price'
import { RatingStars } from '@/components/shared/RatingStars'
import { discountPercent, keySpecs } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { Product } from '@/types/product'

export function productPath(product: Product): string {
  return `/products/${product.slug ?? product.id}`
}

export function ProductCard({
  product,
  className,
  hideFeatured,
  priority,
}: {
  product: Product
  className?: string
  /** First row above the fold: load now instead of lazily */
  priority?: boolean
  /** In a list that is already "featured", the badge is noise */
  hideFeatured?: boolean
}) {
  const { t } = useTranslation()
  const [broken, setBroken] = useState(false)
  const cover = broken ? undefined : (product.imageUrl ?? product.images?.[0])
  const pct = discountPercent(product.price, product.compareAtPrice)
  const specs = keySpecs(product.specs)

  return (
    <Link
      to={productPath(product)}
      className={cn(
        'group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors duration-200 hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        className,
      )}
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        {cover ? (
          <img
            src={cover}
            alt=""
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            onError={() => setBroken(true)}
            className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <ImageOffIcon className="size-8 text-muted-foreground/50" />
          </div>
        )}
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
          {pct != null && (
            <span className="rounded-md bg-brand px-1.5 py-0.5 text-xs font-bold text-brand-foreground tabular">
              −{pct} %
            </span>
          )}
          {product.featured && !hideFeatured && (
            <span className="rounded-md bg-foreground/85 px-1.5 py-0.5 text-[11px] font-semibold text-background">
              {t('product.featuredBadge')}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3.5">
        {product.brand && <span className="text-xs font-medium text-muted-foreground">{product.brand}</span>}
        <h3 className="line-clamp-2 text-sm leading-snug font-medium text-foreground group-hover:underline group-hover:decoration-foreground/30">
          {product.name}
        </h3>
        {specs && <p className="line-clamp-1 text-xs text-muted-foreground">{specs}</p>}
        {(product.reviewCount ?? 0) > 0 && (
          <span className="mt-0.5 flex items-center gap-1.5">
            <RatingStars rating={product.averageRating ?? 0} size={13} />
            <span className="text-xs text-muted-foreground tabular">({product.reviewCount})</span>
          </span>
        )}
        <div className="mt-auto pt-2">
          <Price amount={product.price} compareAt={product.compareAtPrice} size="md" />
        </div>
      </div>
    </Link>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card" aria-hidden>
      <div className="aspect-square animate-pulse bg-muted" />
      <div className="flex flex-col gap-2 p-3.5">
        <div className="h-3 w-16 animate-pulse rounded bg-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
        <div className="mt-2 h-5 w-24 animate-pulse rounded bg-muted" />
      </div>
    </div>
  )
}
