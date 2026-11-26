import type { TFunction } from 'i18next'

/** Category facets arrive as slugs ("perifericos"); show the localized name, or a capitalized slug. */
export function categoryLabel(t: TFunction, value: string): string {
  const fallback = value.charAt(0).toUpperCase() + value.slice(1)
  return t(`categories.${value}`, { defaultValue: fallback })
}

/** First two spec values, as the one-line summary a shopper compares on a card. */
export function keySpecs(specs: Record<string, string> | null | undefined, max = 2): string | null {
  if (!specs) return null
  const values = Object.values(specs).filter(Boolean).slice(0, max)
  return values.length ? values.join(' · ') : null
}

/** The short, human handle for an order (first 8 hex chars of its UUID). */
export function shortOrderId(id: string): string {
  return id.slice(0, 8).toUpperCase()
}

/** Whole-percent saving against the struck "compare at" price, or null when there is none. */
export function discountPercent(amount: number, compareAt?: number | null): number | null {
  if (compareAt == null || compareAt <= amount || compareAt <= 0) return null
  return Math.round(((compareAt - amount) / compareAt) * 100)
}
