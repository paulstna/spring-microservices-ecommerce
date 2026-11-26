import { PackageXIcon, RotateCcwIcon, ShieldCheckIcon, TruckIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { useProduct, useProductBySlug, useRelatedProducts } from '@/api/products'
import { Breadcrumbs } from '@/components/shared/Breadcrumbs'
import { EmptyState } from '@/components/shared/EmptyState'
import { Price } from '@/components/shared/Price'
import { RatingStars } from '@/components/shared/RatingStars'
import { Button } from '@/components/ui/button'
import { ProductCard } from '@/features/catalog/ProductCard'
import { ReviewsSection } from '@/features/reviews/ReviewsSection'
import { formatCurrency } from '@/lib/format'
import { categoryLabel } from '@/lib/labels'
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
    <section className="flex flex-col gap-4" aria-labelledby="related">
      <h2 id="related" className="text-xl font-semibold">
        {t('product.related')}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {related.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}

function DetailSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr]" aria-busy>
      <div className="aspect-square animate-pulse rounded-xl bg-muted" />
      <div className="flex flex-col gap-4">
        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        <div className="h-8 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-10 w-40 animate-pulse rounded bg-muted" />
        <div className="h-24 w-full animate-pulse rounded bg-muted" />
        <div className="h-12 w-full animate-pulse rounded bg-muted" />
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
          <Button asChild>
            <Link to="/products">{t('nav.allProducts')}</Link>
          </Button>
        }
      />
    )
  }

  const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : []
  const saving =
    product.compareAtPrice != null && product.compareAtPrice > product.price
      ? product.compareAtPrice - product.price
      : null
  const specEntries = Object.entries(product.specs ?? {})
  const category = categoryLabel(t, product.category)

  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-col gap-5">
        <Breadcrumbs
          items={[
            { label: t('nav.home'), to: '/' },
            { label: category, to: `/products?category=${encodeURIComponent(product.category)}` },
            { label: product.name },
          ]}
        />

        <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
          <ImageGallery images={images} alt={product.name} />

          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl leading-tight font-bold sm:text-[1.75rem]">{product.name}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {(product.reviewCount ?? 0) > 0 ? (
                  <a href="#reviews" className="flex items-center gap-1.5 hover:text-foreground">
                    <RatingStars rating={product.averageRating ?? 0} size={15} />
                    <span className="font-medium text-foreground tabular">{(product.averageRating ?? 0).toFixed(1)}</span>
                    <span className="underline">{t('reviews.basedOn', { count: product.reviewCount ?? 0 })}</span>
                  </a>
                ) : (
                  <a href="#reviews" className="hover:text-foreground hover:underline">
                    {t('reviews.empty')}
                  </a>
                )}
                {product.brand && (
                  <Link
                    to={`/products?brand=${encodeURIComponent(product.brand)}`}
                    className="font-medium text-foreground hover:underline"
                  >
                    {t('product.moreFrom', { brand: product.brand })}
                  </Link>
                )}
                {product.sku && (
                  <span>
                    {t('product.sku')}: <span className="font-mono text-xs text-foreground">{product.sku}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
              <div className="flex flex-col gap-1">
                <Price amount={product.price} compareAt={product.compareAtPrice} size="xl" showDiscount />
                {saving != null && (
                  <p className="text-sm font-medium text-ok">{t('product.save', { amount: formatCurrency(saving) })}</p>
                )}
                <p className="text-xs text-muted-foreground">{t('product.taxNote')}</p>
              </div>
              <StockIndicator productId={product.id} />
              <AddToCartButton product={product} />
              <ul className="flex flex-col gap-2 border-t border-border pt-4 text-sm text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />
                  {t('product.assure1')}
                </li>
                <li className="flex items-start gap-2.5">
                  <RotateCcwIcon className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />
                  {t('product.assure2')}
                </li>
                <li className="flex items-start gap-2.5">
                  <TruckIcon className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />
                  {t('product.assure3')}
                </li>
              </ul>
            </div>

            {specEntries.length > 0 && (
              <div className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold">{t('product.highlights')}</h2>
                <dl className="grid grid-cols-2 gap-2">
                  {specEntries.slice(0, 4).map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-muted px-3 py-2">
                      <dt className="text-xs text-muted-foreground">{k}</dt>
                      <dd className="text-sm font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                {specEntries.length > 4 && (
                  <a href="#specs" className="w-fit text-sm font-semibold underline-offset-4 hover:underline">
                    {t('product.allSpecs', { count: specEntries.length })}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <nav
        aria-label={t('product.sections')}
        className="sticky top-[113px] z-30 -mx-4 hidden border-y border-border bg-card/95 px-4 backdrop-blur md:block sm:-mx-6 sm:px-6"
      >
        <ul className="flex gap-6 text-sm font-medium">
          <li>
            <a href="#description" className="flex h-11 items-center text-muted-foreground hover:text-foreground">
              {t('product.description')}
            </a>
          </li>
          {specEntries.length > 0 && (
            <li>
              <a href="#specs" className="flex h-11 items-center text-muted-foreground hover:text-foreground">
                {t('product.specs')}
              </a>
            </li>
          )}
          <li>
            <a href="#reviews" className="flex h-11 items-center text-muted-foreground hover:text-foreground">
              {t('reviews.title')}
            </a>
          </li>
        </ul>
      </nav>

      <div className="grid gap-12 lg:grid-cols-2">
        <section id="description" className="flex scroll-mt-44 flex-col gap-3" aria-labelledby="description-h">
          <h2 id="description-h" className="text-xl font-semibold">
            {t('product.description')}
          </h2>
          <p className="max-w-[68ch] text-[0.9375rem] leading-relaxed whitespace-pre-line text-foreground/85">
            {product.description}
          </p>
        </section>
        {specEntries.length > 0 && (
          <section id="specs" className="flex scroll-mt-44 flex-col gap-3" aria-labelledby="specs-h">
            <h2 id="specs-h" className="text-xl font-semibold">
              {t('product.specs')}
            </h2>
            <SpecsTable specs={product.specs!} />
          </section>
        )}
      </div>

      <div id="reviews" className="scroll-mt-44">
        <ReviewsSection productId={product.id} />
      </div>

      <RelatedProducts productId={product.id} />
    </div>
  )
}
