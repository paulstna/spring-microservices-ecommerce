import { PackageSearchIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useProducts } from '@/api/products'
import { EmptyState } from '@/components/shared/EmptyState'
import { PaginationControls } from '@/components/shared/PaginationControls'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { FiltersSidebar } from './FiltersSidebar'
import { ProductCard } from './ProductCard'
import { SortSelect } from './SortSelect'
import { useCatalogSearchParams } from './useCatalogSearchParams'

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  )
}

export function CatalogPage() {
  const { t } = useTranslation()
  const { filters, update, clear, activeFilterCount } = useCatalogSearchParams()
  const { data, isLoading, isPlaceholderData } = useProducts(filters)

  return (
    <div className="flex gap-8">
      <aside className="hidden w-60 shrink-0 lg:block">
        <FiltersSidebar
          filters={filters}
          update={update}
          clear={clear}
          activeFilterCount={activeFilterCount}
        />
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold">{t('catalog.title')}</h1>
            {data && (
              <span className="font-mono text-sm text-muted-foreground">
                {t('catalog.results', { count: data.totalElements })}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="lg:hidden">
                  <SlidersHorizontalIcon className="size-4" />
                  {t('catalog.filters')}
                  {activeFilterCount > 0 && (
                    <span className="font-mono text-xs text-primary">({activeFilterCount})</span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 overflow-y-auto p-4">
                <SheetHeader className="p-0">
                  <SheetTitle className="sr-only">{t('catalog.filters')}</SheetTitle>
                </SheetHeader>
                <FiltersSidebar
                  filters={filters}
                  update={update}
                  clear={clear}
                  activeFilterCount={activeFilterCount}
                />
              </SheetContent>
            </Sheet>
            <SortSelect value={filters.sort} onChange={(sort) => update({ sort })} />
          </div>
        </div>

        {isLoading ? (
          <ProductGridSkeleton />
        ) : !data || data.content.length === 0 ? (
          <EmptyState
            icon={PackageSearchIcon}
            title={t('catalog.noResults')}
            body={t('catalog.noResultsBody')}
            action={
              activeFilterCount > 0 ? (
                <Button variant="outline" onClick={clear}>
                  {t('catalog.clearFilters')}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div
              className={cn(
                'grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4',
                isPlaceholderData && 'opacity-60',
              )}
            >
              {data.content.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <PaginationControls page={data} onPageChange={(page) => update({ page })} />
          </>
        )}
      </div>
    </div>
  )
}
