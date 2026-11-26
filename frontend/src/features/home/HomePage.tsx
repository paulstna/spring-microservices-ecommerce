import {
  ArrowRightIcon,
  BellRingIcon,
  CpuIcon,
  HardDriveIcon,
  KeyboardIcon,
  LaptopIcon,
  MonitorIcon,
  PackageIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useCategories, useProducts } from '@/api/products'
import { Price } from '@/components/shared/Price'
import { Button } from '@/components/ui/button'
import { ProductCard, ProductCardSkeleton, productPath } from '@/features/catalog/ProductCard'
import { categoryLabel, discountPercent, keySpecs } from '@/lib/labels'
import type { Product } from '@/types/product'

const categoryIcons: Record<string, LucideIcon> = {
  componentes: CpuIcon,
  perifericos: KeyboardIcon,
  monitores: MonitorIcon,
  laptops: LaptopIcon,
  almacenamiento: HardDriveIcon,
}

/** The featured product with the deepest real discount, else the first featured one. */
function pickSpotlight(products: Product[] | undefined): Product | undefined {
  if (!products?.length) return undefined
  return [...products].sort(
    (a, b) =>
      (discountPercent(b.price, b.compareAtPrice) ?? 0) - (discountPercent(a.price, a.compareAtPrice) ?? 0),
  )[0]
}

function Spotlight({ product }: { product: Product | undefined }) {
  const { t } = useTranslation()
  if (!product) {
    return <div className="aspect-[4/3] animate-pulse rounded-xl bg-muted lg:aspect-auto" aria-hidden />
  }
  const cover = product.imageUrl ?? product.images?.[0]
  const specs = keySpecs(product.specs, 3)
  return (
    <Link
      to={productPath(product)}
      className="group relative grid overflow-hidden rounded-xl border border-border bg-card sm:max-h-80 sm:grid-cols-[1.1fr_1fr] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted sm:aspect-auto">
        {cover && (
          <img
            src={cover}
            alt=""
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className="flex flex-col justify-center gap-3 p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl leading-tight font-semibold group-hover:underline group-hover:decoration-foreground/30">
            {product.name}
          </h2>
          <p className="text-sm text-muted-foreground">{[product.brand, specs].filter(Boolean).join(' · ')}</p>
        </div>
        <Price amount={product.price} compareAt={product.compareAtPrice} size="lg" showDiscount />
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
          {t('home.seeProduct')}
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  )
}

function Promises() {
  const { t } = useTranslation()
  const items: { icon: LucideIcon; title: string; body: string }[] = [
    { icon: ShieldCheckIcon, title: t('home.promise1Title'), body: t('home.promise1Body') },
    { icon: RotateCcwIcon, title: t('home.promise2Title'), body: t('home.promise2Body') },
    { icon: BellRingIcon, title: t('home.promise3Title'), body: t('home.promise3Body') },
  ]
  return (
    <ul className="grid divide-y divide-border rounded-xl border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      {items.map(({ icon: Icon, title, body }) => (
        <li key={title} className="flex items-start gap-3 p-4">
          <Icon className="mt-0.5 size-5 shrink-0 text-foreground" strokeWidth={1.75} aria-hidden />
          <span className="flex flex-col">
            <span className="text-sm font-semibold">{title}</span>
            <span className="text-sm text-muted-foreground">{body}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

function Categories() {
  const { t } = useTranslation()
  const { data: categories, isLoading } = useCategories()
  return (
    <section className="flex flex-col gap-4" aria-labelledby="home-categories">
      <h2 id="home-categories" className="text-xl font-semibold">
        {t('home.categories')}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-[76px] animate-pulse rounded-xl bg-muted" aria-hidden />
            ))
          : categories?.map((facet) => {
              const Icon = categoryIcons[facet.value] ?? PackageIcon
              return (
                <Link
                  key={facet.value}
                  to={`/products?category=${encodeURIComponent(facet.value)}`}
                  className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted transition-colors group-hover:bg-foreground group-hover:text-background">
                    <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold">{categoryLabel(t, facet.value)}</span>
                    <span className="text-xs text-muted-foreground">
                      {t('home.productCount', { count: facet.count })}
                    </span>
                  </span>
                </Link>
              )
            })}
      </div>
    </section>
  )
}

function Featured({ products, isLoading }: { products: Product[] | undefined; isLoading: boolean }) {
  const { t } = useTranslation()
  return (
    <section className="flex flex-col gap-4" aria-labelledby="home-featured">
      <div className="flex items-end justify-between gap-4">
        <h2 id="home-featured" className="text-xl font-semibold">
          {t('home.featured')}
        </h2>
        <Link to="/products?featured=true" className="inline-flex items-center gap-1 text-sm font-semibold hover:underline">
          {t('common.viewAll')}
          <ArrowRightIcon className="size-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : products?.map((product, i) => <ProductCard key={product.id} product={product} hideFeatured priority={i < 4} />)}
      </div>
    </section>
  )
}

export function HomePage() {
  const { t } = useTranslation()
  const { data, isLoading } = useProducts({ featured: true, size: 8, page: 0 })
  const spotlight = pickSpotlight(data?.content)

  return (
    <div className="flex flex-col gap-10">
      <section className={`grid items-stretch gap-6 ${spotlight || isLoading ? 'lg:grid-cols-[1fr_1.35fr]' : ''}`}>
        <div className="flex flex-col justify-center gap-5 py-2">
          <h1 className="text-[2.25rem] leading-[1.08] font-bold tracking-[-0.025em] sm:text-5xl">
            {t('home.heroTitle')}
          </h1>
          <p className="max-w-md text-base text-muted-foreground sm:text-lg">{t('home.heroBody')}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/products">
                {t('home.heroCta')}
                <ArrowRightIcon />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/products?featured=true">{t('home.heroSecondary')}</Link>
            </Button>
          </div>
        </div>
        {(spotlight || isLoading) && <Spotlight product={spotlight} />}
      </section>

      <Featured products={data?.content} isLoading={isLoading} />
      <Categories />
      <Promises />
    </div>
  )
}
