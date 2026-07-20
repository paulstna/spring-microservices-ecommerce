import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ProductFilters } from '@/types/product'

/** Catalog state lives in the URL so filters survive refresh and are shareable. */
export function useCatalogSearchParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = useMemo<ProductFilters>(() => {
    const num = (key: string) => {
      const v = searchParams.get(key)
      return v !== null && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : undefined
    }
    return {
      q: searchParams.get('q') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      brand: searchParams.get('brand') ?? undefined,
      minPrice: num('minPrice'),
      maxPrice: num('maxPrice'),
      inStock: searchParams.get('inStock') === 'true' ? true : undefined,
      featured: searchParams.get('featured') === 'true' ? true : undefined,
      minRating: num('minRating'),
      sort: searchParams.get('sort') ?? undefined,
      page: num('page') ?? 0,
      size: 12,
    }
  }, [searchParams])

  const update = useCallback(
    (patch: Partial<Record<keyof ProductFilters, string | number | boolean | undefined>>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [key, value] of Object.entries(patch)) {
            if (value === undefined || value === '' || value === false) {
              next.delete(key)
            } else {
              next.set(key, String(value))
            }
          }
          // any filter change resets pagination, unless the change IS the page
          if (!('page' in patch)) {
            next.delete('page')
          }
          return next
        },
        { replace: false },
      )
    },
    [setSearchParams],
  )

  const clear = useCallback(() => setSearchParams({}), [setSearchParams])

  const activeFilterCount = ['q', 'category', 'brand', 'minPrice', 'maxPrice', 'inStock', 'featured', 'minRating']
    .filter((k) => searchParams.has(k)).length

  return { filters, update, clear, activeFilterCount }
}
