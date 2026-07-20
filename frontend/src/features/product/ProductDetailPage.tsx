import { PackageXIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { useProduct, useProductBySlug, useRelatedProducts } from '@/api/products'
import { EmptyState } from '@/components/shared/EmptyState'
import { Price } from '@/components/shared/Price'
import { RatingStars } from '@/components/shared/RatingStars'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductCard } from '@/features/catalog/ProductCard'
import { ReviewsSection } from '@/features/reviews/ReviewsSection'
import { formatCurrency } from '@/lib/format'
import { AddToCartButton } from './AddToCartButton'
import { ImageGallery } from './ImageGallery'
import { SpecsTable } from './SpecsTable'
import { StockIndicator } from './StockIndicator'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function RelatedProducts({ productId }: { productId: string }) {
  const { t } = useTranslation()
  const { data: related } = useRelatedProducts(productId)
  if (!related?.length) return null
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-base font-semibold">{t('product.related')}</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {related.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}

function DetailSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <Skeleton className="aspect-square w-full" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-12 w-64" />
      </div>
    </div>
  )
}

export function ProductDetailPage() {
  const { t } = useTranslation()
  const { handle } = useParams<{ handle: string }>()
  const isUuid = !!handle && UUID_RE.test(handle)
  const byId = useProduct(isUuid ? handle : undefined)
  const bySlug = useProductBySlug(!isUuid ? handle : undefined)
  const { data: product, isLoading, isError } = isUuid ? byId : bySlug

  if (isLoading) return <DetailSkeleton />
  if (isError || !product) {
    return (
      <EmptyState
        icon={PackageXIcon}
        title={t('product.notFound')}
        body={t('product.notFoundBody')}
        action={
          <Button asChild variant="outline">
            <Link to="/products">{t('nav.catalog')}</Link>
          </Button>
        }
      />
    )
  }

  const images = product.images?.length
    ? product.images
    : product.imageUrl
      ? [product.imageUrl]
      : []
  const saving =
    product.compareAtPrice != null && product.compareAtPrice > product.price
      ? product.compareAtPrice - product.price
      : null

  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-8 lg:grid-cols-2">
        <ImageGallery images={images} alt={product.name} />

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground uppercase">
            <Link
              to={`/products?category=${encodeURIComponent(product.category)}`}
              className="tracking-wider hover:text-info"
            >
              {product.category}
            </Link>
            {product.brand && (
              <>
                <span aria-hidden>/</span>
                <Link
                  to={`/products?brand=${encodeURIComponent(product.brand)}`}
                  className="tracking-wider hover:text-info"
                >
                  {product.brand}
                </Link>
              </>
            )}
            {product.sku && (
              <span className="ml-auto text-[10px]">[ {t('product.sku')}: {product.sku} ]</span>
            )}
          </div>

          <h1 className="text-2xl font-bold sm:text-3xl">{product.name}</h1>

          {(product.reviewCount ?? 0) > 0 && (
            <a href="#reviews" className="flex w-fit items-center gap-2">
              <RatingStars rating={product.averageRating ?? 0} />
              <span className="font-mono text-sm text-muted-foreground">
                {(product.averageRating ?? 0).toFixed(1)} · {product.reviewCount}
              </span>
            </a>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Price amount={product.price} compareAt={product.compareAtPrice} size="lg" />
            {saving != null && (
              <Badge variant="outline" className="border-deal/40 text-deal">
                {t('product.save', { amount: formatCurrency(saving) })}
              </Badge>
            )}
          </div>

          <StockIndicator productId={product.id} />

          <Separator />

          <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/85">
            {product.description}
          </p>

          <div className="mt-2">
            <AddToCartButton product={product} />
          </div>
        </div>
      </div>

      {product.specs && Object.keys(product.specs).length > 0 && (
        <SpecsTable specs={product.specs} />
      )}

      <div id="reviews">
        <ReviewsSection productId={product.id} />
      </div>

      <RelatedProducts productId={product.id} />
    </div>
  )
}
