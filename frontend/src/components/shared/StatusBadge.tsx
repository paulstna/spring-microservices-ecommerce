import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { DeliveryStatus, OrderStatus, StockStatus } from '@/types/enums'

export type Availability = 'IN_STOCK' | 'LOW' | 'OUT'

/** Where a stock row sits against the low-stock threshold the back-office filters by. */
export function availabilityOf(availableStock: number, lowStockThreshold: number): Availability {
  if (availableStock <= 0) return 'OUT'
  return availableStock <= lowStockThreshold ? 'LOW' : 'IN_STOCK'
}

export type Tone = 'ok' | 'warn' | 'bad' | 'neutral' | 'info'

/** Soft tint + coloured text; the dot repeats the tone so colour is never the only carrier. */
export const toneClasses: Record<Tone, string> = {
  ok: 'bg-ok/10 text-ok',
  warn: 'bg-warn/12 text-warn',
  bad: 'bg-destructive/10 text-destructive',
  info: 'bg-info/10 text-info',
  neutral: 'bg-muted text-muted-foreground',
}

const dotClasses: Record<Tone, string> = {
  ok: 'bg-ok',
  warn: 'bg-warn',
  bad: 'bg-destructive',
  info: 'bg-info',
  neutral: 'bg-muted-foreground/60',
}

const orderTones: Record<OrderStatus, Tone> = {
  CREATED: 'neutral',
  INVENTORY_RESERVED: 'warn',
  PAYMENT_CHARGED: 'warn',
  CONFIRMED: 'ok',
  FAILED: 'bad',
  CANCELLED: 'neutral',
}

const deliveryTones: Record<DeliveryStatus, Tone> = {
  PENDING: 'neutral',
  CREATED: 'neutral',
  PREPARING: 'warn',
  SHIPPED: 'info',
  IN_TRANSIT: 'info',
  DELIVERED: 'ok',
  FAILED: 'bad',
  CANCELLED: 'neutral',
}

const stockTones: Record<StockStatus, Tone> = {
  AVAILABLE: 'ok',
  RESERVED: 'warn',
  CONFIRMED: 'ok',
  RELEASED: 'neutral',
  INSUFFICIENT: 'bad',
}

// Not a backend enum: how much of a stock row is left to sell. `StockStatus`
// answers "is there enough for this reservation", which a row on its own cannot.
const availabilityTones: Record<Availability, Tone> = {
  IN_STOCK: 'ok',
  LOW: 'warn',
  OUT: 'bad',
}

export function toneFor(kind: StatusBadgeProps['kind'], value: string): Tone {
  return kind === 'order'
    ? (orderTones[value as OrderStatus] ?? 'neutral')
    : kind === 'delivery'
      ? (deliveryTones[value as DeliveryStatus] ?? 'neutral')
      : kind === 'availability'
        ? (availabilityTones[value as Availability] ?? 'neutral')
        : (stockTones[value as StockStatus] ?? 'neutral')
}

interface StatusBadgeProps {
  kind: 'order' | 'delivery' | 'stock' | 'availability'
  value: string
  className?: string
}

export function StatusBadge({ kind, value, className }: StatusBadgeProps) {
  const { t } = useTranslation()
  const tone = toneFor(kind, value)
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap',
        toneClasses[tone],
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', dotClasses[tone])} aria-hidden />
      {t(`status.${kind}.${value}`, { defaultValue: value })}
    </span>
  )
}
