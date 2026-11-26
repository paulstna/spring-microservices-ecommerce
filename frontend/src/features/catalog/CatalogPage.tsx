import { PackageSearchIcon, SlidersHorizontalIcon, XIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useProducts } from '@/api/products'
import { Breadcrumbs, type Crumb } from '@/components/shared/Breadcrumbs'
import { EmptyState } from '@/components/shared/EmptyState'
import { PaginationControls } from '@/components/shared/PaginationControls'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { formatCurrency } from '@/lib/format'
import { categoryLabel } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { ProductFilters } from '@/types/product'
import { FiltersSidebar } from './FiltersSidebar'
import { ProductCard, ProductCardSkeleton } from './ProductCard'
import { SortSelect } from './SortSelect'
import { useCatalogSearchParams } from './useCatalogSearchParams'

type FilterKey = 'q' | 'category' | 'brand' | 'minPrice' | 'maxPrice' | 'inStock' | 'featured' | 'minRating'

function useActiveChips(filters: ProductFilters) {
  const { t } = useTranslation()
  const chips: { key: FilterKey; label: string }[] = []
  if (filters.q) chips.push({ key: 'q', label: `“${filters.q}”` })
  if (filters.category) chips.push({ key: 'category', label: categoryLabel(t, filters.category) })
  if (filters.brand) chips.push({ key: 'brand', label: filters.brand })
  if (filters.minPrice != null) chips.push({ key: 'minPrice', label: `${t('common.from')} ${formatCurrency(filters.minPrice)}` })
  if (filters.maxPrice != null) chips.push({ key: 'maxPrice', label: `${t('common.to')} ${formatCurrency(filters.maxPrice)}` })
  if (filters.inStock) chips.push({ key: 'inStock', label: t('catalog.inStock') })
  if (filters.featured) chips.push({ key: 'featured', label: t('catalog.featured') })
  if (filters.minRating) chips.push({ key: 'minRating', label: t('catalog.ratingChip', { count: filters.minRating }) })
  return chips
}

export function CatalogPage() {
  const { t } = useTranslation()
  const { filters, update, clear, activeFilterCount } = useCatalogSearchParams()
  const { data, isLoading, isPlaceholderData, isError, refetch } = useProducts(filters)
  const chips = useActiveChips(filters)
  const [sheetOpen, setSheetOpen] = useState(false)

  const title = filters.q
    ? t('catalog.resultsFor', { q: filters.q })
    : filters.category
      ? categoryLabel(t, filters.category)
      : filters.featured
        ? t('home.featured')
        : t('nav.allProducts')

  const crumbs: Crumb[] = [{ label: t('nav.home'), to: '/' }, { label: t('nav.catalog'), to: '/products' }]
  if (filters.category) crumbs.push({ label: categoryLabel(t, filters.category) })
  else if (filters.q) crumbs.push({ label: t('catalog.search') })

  return (
    <div className="flex flex-col gap-5">
      <Breadcrumbs items={crumbs} />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="truncate text-2xl font-bold sm:text-[1.75rem]">{title}</h1>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {data ? t('catalog.results', { count: data.totalElements }) : ' '}
          </p>
        </div>
      </div>

      <div className="flex gap-8">
        <aside className="hidden w-60 shrink-0 lg:block" aria-label={t('catalog.filters')}>
          <div className="sticky top-36">
            <FiltersSidebar filters={filters} update={update} />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-border pb-4">
            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="lg:hidden">
                  <SlidersHorizontalIcon />
                  {t('catalog.filters')}
                  {activeFilterCount > 0 && (
                    <span className="flex size-5 items-center justify-center rounded-full bg-foreground text-[11px] font-bold text-background">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-[88vw] max-w-sm flex-col gap-0 p-0">
                <SheetHeader className="border-b border-border px-4 py-4">
                  <SheetTitle>{t('catalog.filters')}</SheetTitle>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto p-4">
                  <FiltersSidebar filters={filters} update={update} />
                </div>
                <SheetFooter className="flex-row gap-2 border-t border-border p-4">
                  <Button variant="outline" className="flex-1" onClick={clear} disabled={activeFilterCount === 0}>
                    {t('catalog.clearFilters')}
                  </Button>
                  <Button className="flex-1" onClick={() => setSheetOpen(false)}>
                    {data ? t('catalog.showResults', { count: data.totalElements }) : t('common.close')}
                  </Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>

            <ul className="flex flex-1 flex-wrap items-center gap-2" aria-label={t('catalog.activeFilters')}>
              {chips.map((chip) => (
                <li key={chip.key}>
                  <button
                    type="button"
                    onClick={() => update({ [chip.key]: undefined })}
                    className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card pr-2 pl-3 text-sm transition-colors hover:border-foreground/40"
                    aria-label={t('catalog.removeFilter', { label: chip.label })}
                  >
                    {chip.label}
                    <XIcon className="size-3.5 text-muted-foreground" aria-hidden />
                  </button>
                </li>
              ))}
              {chips.length > 1 && (
                <li>
                  <button
                    type="button"
                    onClick={clear}
                    className="h-8 cursor-pointer px-2 text-sm font-semibold underline-offset-4 hover:underline"
                  >
                    {t('catalog.clearFilters')}
                  </button>
                </li>
              )}
            </ul>

            <SortSelect value={filters.sort} onChange={(sort) => update({ sort })} />
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4" aria-busy>
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : isError ? (
            <EmptyState
              icon={PackageSearchIcon}
              title={t('errors.loadTitle')}
              body={t('errors.loadBody')}
              action={<Button onClick={() => void refetch()}>{t('common.retry')}</Button>}
            />
          ) : !data || data.content.length === 0 ? (
            <EmptyState
              icon={PackageSearchIcon}
              title={t('catalog.noResults')}
              body={filters.q ? t('catalog.noResultsQuery', { q: filters.q }) : t('catalog.noResultsBody')}
              action={
                <>
                  {activeFilterCount > 0 && <Button onClick={clear}>{t('catalog.clearFilters')}</Button>}
                  <Button asChild variant="outline">
                    <Link to="/products?featured=true">{t('catalog.seeFeatured')}</Link>
                  </Button>
                </>
              }
            />
          ) : (
            <>
              <div
                aria-busy={isPlaceholderData}
                className={cn(
                  'grid grid-cols-2 gap-3 transition-opacity sm:gap-4 md:grid-cols-3 xl:grid-cols-4',
                  isPlaceholderData && 'pointer-events-none opacity-50',
                )}
              >
                {data.content.map((product, i) => (
                  <ProductCard key={product.id} product={product} priority={i < 4} />
                ))}
              </div>
              <PaginationControls page={data} onPageChange={(page) => update({ page })} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
