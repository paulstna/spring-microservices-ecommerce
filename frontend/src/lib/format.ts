import { format as dfFormat, formatDistanceToNow } from 'date-fns'
import { enUS, es } from 'date-fns/locale'
import i18n from '@/i18n'

function dateLocale() {
  return i18n.language?.startsWith('es') ? es : enUS
}

function intlLocale() {
  return i18n.language?.startsWith('es') ? 'es' : 'en'
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat(intlLocale(), {
    style: 'currency',
    currency,
  }).format(amount)
}

export function formatDate(iso: string): string {
  return dfFormat(new Date(iso), 'PP', { locale: dateLocale() })
}

export function formatDateTime(iso: string): string {
  return dfFormat(new Date(iso), 'PPp', { locale: dateLocale() })
}

export function formatRelative(iso: string): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true, locale: dateLocale() })
}

/** yyyy-MM-dd for LocalDate query params and date inputs */
export function toIsoDate(date: Date): string {
  return dfFormat(date, 'yyyy-MM-dd')
}
