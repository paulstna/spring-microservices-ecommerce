import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useBrands, useCategories } from '@/api/products'
import { RatingStars } from '@/components/shared/RatingStars'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { categoryLabel } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { Facet, ProductFilters } from '@/types/product'

type Patch = Partial<Record<keyof ProductFilters, string | number | boolean | undefined>>

interface FiltersSidebarProps {
  filters: ProductFilters
  update: (patch: Patch) => void
}

const BRANDS_COLLAPSED = 6

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-1 border-b border-border pb-5 last:border-b-0">
      <legend className="mb-2 text-sm font-semibold text-foreground">{title}</legend>
      {children}
    </fieldset>
  )
}

/** Single-choice facet (the API filters by one value): radio semantics, click again to clear. */
function FacetOptions({
  name,
  facets,
  selected,
  onSelect,
  format = (v) => v,
  collapseAfter,
}: {
  name: string
  facets: Facet[] | undefined
  selected: string | undefined
  onSelect: (value: string | undefined) => void
  format?: (value: string) => string
  collapseAfter?: number
}) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  if (!facets) {
    return (
      <div className="flex flex-col gap-2" aria-hidden>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-5 animate-pulse rounded bg-muted" />
        ))}
      </div>
    )
  }
  const selectedIndex = facets.findIndex((f) => f.value === selected)
  const limit =
    collapseAfter && !expanded && facets.length > collapseAfter + 1
      ? Math.max(collapseAfter, selectedIndex + 1)
      : facets.length
  return (
    <div className="flex flex-col" role="radiogroup">
      {facets.slice(0, limit).map((facet) => {
        const active = selected === facet.value
        return (
          <label
            key={facet.value}
            className="group flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-sm hover:bg-muted"
          >
            <input
              type="radio"
              name={name}
              checked={active}
              onChange={() => onSelect(facet.value)}
              onClick={() => active && onSelect(undefined)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                'flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-ring/40',
                active ? 'border-foreground bg-foreground' : 'border-input bg-card group-hover:border-foreground/50',
              )}
            >
              {active && <span className="size-1.5 rounded-full bg-background" />}
            </span>
            <span className={cn('flex-1 truncate', active && 'font-semibold')}>{format(facet.value)}</span>
            <span className="text-xs text-muted-foreground tabular">{facet.count}</span>
          </label>
        )
      })}
      {limit < facets.length && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-1 w-fit cursor-pointer px-1.5 text-sm font-semibold underline-offset-4 hover:underline"
        >
          {t('catalog.showMore', { count: facets.length - limit })}
        </button>
      )}
      {expanded && collapseAfter && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="mt-1 w-fit cursor-pointer px-1.5 text-sm font-semibold underline-offset-4 hover:underline"
        >
          {t('catalog.showLess')}
        </button>
      )}
    </div>
  )
}

export function FiltersSidebar({ filters, update }: FiltersSidebarProps) {
  const { t } = useTranslation()
  const { data: categories } = useCategories()
  const { data: brands } = useBrands()
  const [minPrice, setMinPrice] = useState(filters.minPrice?.toString() ?? '')
  const [maxPrice, setMaxPrice] = useState(filters.maxPrice?.toString() ?? '')

  useEffect(() => {
    setMinPrice(filters.minPrice?.toString() ?? '')
    setMaxPrice(filters.maxPrice?.toString() ?? '')
  }, [filters.minPrice, filters.maxPrice])

  const min = minPrice ? Number(minPrice) : undefined
  const max = maxPrice ? Number(maxPrice) : undefined
  const priceInvalid = min !== undefined && max !== undefined && min > max
  const priceDirty = min !== filters.minPrice || max !== filters.maxPrice

  const applyPrices = () => {
    if (priceInvalid) return
    update({ minPrice: min, maxPrice: max })
  }

  return (
    <div className="flex flex-col gap-5">
      <Section title={t('catalog.category')}>
        <FacetOptions
          name="category"
          facets={categories}
          selected={filters.category}
          onSelect={(category) => update({ category })}
          format={(v) => categoryLabel(t, v)}
        />
      </Section>

      <Section title={t('catalog.brand')}>
        <FacetOptions
          name="brand"
          facets={brands}
          selected={filters.brand}
          onSelect={(brand) => update({ brand })}
          collapseAfter={BRANDS_COLLAPSED}
        />
      </Section>

      <Section title={t('catalog.price')}>
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            applyPrices()
          }}
        >
          <div className="flex items-center gap-2">
            <label className="flex-1">
              <span className="sr-only">{t('catalog.minPrice')}</span>
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                placeholder={t('catalog.minPrice')}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="tabular"
                aria-invalid={priceInvalid || undefined}
              />
            </label>
            <span className="text-muted-foreground" aria-hidden>
              –
            </span>
            <label className="flex-1">
              <span className="sr-only">{t('catalog.maxPrice')}</span>
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                placeholder={t('catalog.maxPrice')}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="tabular"
                aria-invalid={priceInvalid || undefined}
              />
            </label>
          </div>
          {priceInvalid && (
            <p className="text-xs text-destructive" role="alert">
              {t('catalog.priceRangeInvalid')}
            </p>
          )}
          <Button type="submit" variant="outline" size="sm" disabled={!priceDirty || priceInvalid}>
            {t('catalog.applyPrice')}
          </Button>
        </form>
      </Section>

      <Section title={t('catalog.availability')}>
        <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-sm hover:bg-muted">
          <Checkbox
            checked={filters.inStock === true}
            onCheckedChange={(checked) => update({ inStock: checked === true ? true : undefined })}
          />
          {t('catalog.inStock')}
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-sm hover:bg-muted">
          <Checkbox
            checked={filters.featured === true}
            onCheckedChange={(checked) => update({ featured: checked === true ? true : undefined })}
          />
          {t('catalog.featured')}
        </label>
      </Section>

      <Section title={t('catalog.minRating')}>
        <div className="flex flex-col" role="radiogroup">
          {[4, 3, 2, 1].map((stars) => {
            const active = filters.minRating === stars
            return (
              <label
                key={stars}
                className="group flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 hover:bg-muted"
              >
                <input
                  type="radio"
                  name="minRating"
                  checked={active}
                  onChange={() => update({ minRating: stars })}
                  onClick={() => active && update({ minRating: undefined })}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    'flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-ring/40',
                    active ? 'border-foreground bg-foreground' : 'border-input bg-card group-hover:border-foreground/50',
                  )}
                >
                  {active && <span className="size-1.5 rounded-full bg-background" />}
                </span>
                <RatingStars rating={stars} size={14} />
                <span className={cn('text-sm text-muted-foreground', active && 'font-semibold text-foreground')}>
                  {t('catalog.andUp')}
                </span>
              </label>
            )
          })}
        </div>
      </Section>
    </div>
  )
}
