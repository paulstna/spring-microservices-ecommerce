import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBrands, useCategories } from '@/api/products'
import { RatingStars } from '@/components/shared/RatingStars'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import type { Facet, ProductFilters } from '@/types/product'

interface FiltersSidebarProps {
  filters: ProductFilters
  update: (patch: Partial<Record<keyof ProductFilters, string | number | boolean | undefined>>) => void
  clear: () => void
  activeFilterCount: number
}

function FacetList({
  title,
  facets,
  selected,
  onSelect,
}: {
  title: string
  facets: Facet[] | undefined
  selected: string | undefined
  onSelect: (value: string | undefined) => void
}) {
  if (!facets?.length) return null
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-2 font-mono text-[11px] tracking-widest text-muted-foreground uppercase">
        {title}
      </legend>
      {facets.map((facet) => {
        const active = selected === facet.value
        return (
          <button
            key={facet.value}
            type="button"
            onClick={() => onSelect(active ? undefined : facet.value)}
            aria-pressed={active}
            className={cn(
              'flex cursor-pointer items-center justify-between rounded-md px-2 py-1 text-left text-sm capitalize transition-colors',
              active ? 'bg-primary/15 text-primary' : 'text-foreground/80 hover:bg-accent',
            )}
          >
            <span>{facet.value}</span>
            <span className="font-mono text-xs text-muted-foreground">{facet.count}</span>
          </button>
        )
      })}
    </fieldset>
  )
}

export function FiltersSidebar({ filters, update, clear, activeFilterCount }: FiltersSidebarProps) {
  const { t } = useTranslation()
  const { data: categories } = useCategories()
  const { data: brands } = useBrands()
  const [minPrice, setMinPrice] = useState(filters.minPrice?.toString() ?? '')
  const [maxPrice, setMaxPrice] = useState(filters.maxPrice?.toString() ?? '')

  useEffect(() => {
    setMinPrice(filters.minPrice?.toString() ?? '')
    setMaxPrice(filters.maxPrice?.toString() ?? '')
  }, [filters.minPrice, filters.maxPrice])

  const applyPrices = () => {
    update({
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold tracking-wider uppercase">
          {t('catalog.filters')}
        </h2>
        {activeFilterCount > 0 && (
          <Button variant="ghost" size="sm" onClick={clear} className="h-7 text-xs">
            {t('catalog.clearFilters')}
          </Button>
        )}
      </div>

      <FacetList
        title={t('catalog.category')}
        facets={categories}
        selected={filters.category}
        onSelect={(category) => update({ category })}
      />

      <FacetList
        title={t('catalog.brand')}
        facets={brands}
        selected={filters.brand}
        onSelect={(brand) => update({ brand })}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-mono text-[11px] tracking-widest text-muted-foreground uppercase">
          {t('catalog.price')}
        </legend>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            placeholder={t('catalog.minPrice')}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            onBlur={applyPrices}
            onKeyDown={(e) => e.key === 'Enter' && applyPrices()}
            className="font-mono text-sm"
            aria-label={t('catalog.minPrice')}
          />
          <span className="text-muted-foreground">–</span>
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            placeholder={t('catalog.maxPrice')}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            onBlur={applyPrices}
            onKeyDown={(e) => e.key === 'Enter' && applyPrices()}
            className="font-mono text-sm"
            aria-label={t('catalog.maxPrice')}
          />
        </div>
      </fieldset>

      <div className="flex items-center justify-between">
        <Label htmlFor="filter-instock" className="text-sm">
          {t('catalog.inStock')}
        </Label>
        <Switch
          id="filter-instock"
          checked={filters.inStock === true}
          onCheckedChange={(checked) => update({ inStock: checked ? true : undefined })}
        />
      </div>

      <div className="flex items-center justify-between">
        <Label htmlFor="filter-featured" className="text-sm">
          {t('catalog.featured')}
        </Label>
        <Switch
          id="filter-featured"
          checked={filters.featured === true}
          onCheckedChange={(checked) => update({ featured: checked ? true : undefined })}
        />
      </div>

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-2 font-mono text-[11px] tracking-widest text-muted-foreground uppercase">
          {t('catalog.minRating')}
        </legend>
        {[4, 3, 2, 1].map((stars) => {
          const active = filters.minRating === stars
          return (
            <button
              key={stars}
              type="button"
              aria-pressed={active}
              onClick={() => update({ minRating: active ? undefined : stars })}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 transition-colors',
                active ? 'bg-primary/15' : 'hover:bg-accent',
              )}
            >
              <RatingStars rating={stars} size={13} />
              <span className="text-xs text-muted-foreground">{t('catalog.andUp')}</span>
            </button>
          )
        })}
      </fieldset>
    </div>
  )
}
