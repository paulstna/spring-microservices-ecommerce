import { ArrowRightIcon, CpuIcon, GamepadIcon, HardDriveIcon, KeyboardIcon, LaptopIcon, MonitorIcon, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useCategories, useProducts } from '@/api/products'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductCard } from '@/features/catalog/ProductCard'

const categoryIcons: Record<string, LucideIcon> = {
  componentes: CpuIcon,
  perifericos: KeyboardIcon,
  monitores: MonitorIcon,
  laptops: LaptopIcon,
  almacenamiento: HardDriveIcon,
}

function Hero() {
  const { t } = useTranslation()
  return (
    <section className="chamfer relative overflow-hidden rounded-lg border border-border bg-card">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 80% at 80% 20%, oklch(0.585 0.213 285 / 25%), transparent), radial-gradient(ellipse 40% 60% at 15% 90%, oklch(0.78 0.13 220 / 12%), transparent)',
        }}
      />
      <div className="relative flex flex-col gap-4 px-6 py-14 sm:px-12 sm:py-20">
        <span className="font-mono text-xs tracking-[0.3em] text-info uppercase">
          {t('home.heroEyebrow')}
        </span>
        <h1 className="max-w-xl text-4xl font-bold sm:text-5xl">{t('home.heroTitle')}</h1>
        <p className="max-w-lg text-muted-foreground">{t('home.heroBody')}</p>
        <div className="mt-2">
          <Button asChild size="lg" className="chamfer-sm rounded-none px-8">
            <Link to="/products">
              {t('home.heroCta')}
              <ArrowRightIcon className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

function Categories() {
  const { t } = useTranslation()
  const { data: categories } = useCategories()
  if (!categories?.length) return null
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{t('home.categories')}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {categories.map((facet) => {
          const Icon = categoryIcons[facet.value] ?? GamepadIcon
          return (
            <Link
              key={facet.value}
              to={`/products?category=${encodeURIComponent(facet.value)}`}
              className="group chamfer-sm flex flex-col items-start gap-3 border border-border bg-card p-4 transition-colors hover:border-primary/50"
              aria-label={t('home.browseCategory', { category: facet.value })}
            >
              <Icon className="size-6 text-primary transition-transform group-hover:scale-110" />
              <div className="flex w-full items-baseline justify-between">
                <span className="text-sm font-medium capitalize">{facet.value}</span>
                <span className="font-mono text-xs text-muted-foreground">{facet.count}</span>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

function Featured() {
  const { t } = useTranslation()
  const { data, isLoading } = useProducts({ featured: true, size: 8, page: 0 })
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t('home.featured')}</h2>
        <Button asChild variant="ghost" size="sm">
          <Link to="/products?featured=true">
            {t('common.viewAll')}
            <ArrowRightIcon className="size-4" />
          </Link>
        </Button>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-3/4 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {data?.content.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      )}
    </section>
  )
}

export function HomePage() {
  return (
    <div className="flex flex-col gap-10">
      <Hero />
      <Categories />
      <Featured />
    </div>
  )
}
