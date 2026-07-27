import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { DeliveryStatus, OrderStatus, StockStatus } from '@/types/enums'

export type Availability = 'IN_STOCK' | 'LOW' | 'OUT'

/** Where a stock row sits against the low-stock threshold the back-office filters by. */
export function availabilityOf(availableStock: number, lowStockThreshold: number): Availability {
  if (availableStock <= 0) return 'OUT'
  return availableStock <= lowStockThreshold ? 'LOW' : 'IN_STOCK'
}

type Tone = 'ok' | 'warn' | 'bad' | 'neutral' | 'info'

const toneClasses: Record<Tone, string> = {
  ok: 'border-ok/40 bg-ok/10 text-ok',
  warn: 'border-deal/40 bg-deal/10 text-deal',
  bad: 'border-destructive/40 bg-destructive/10 text-destructive',
  info: 'border-info/40 bg-info/10 text-info',
  neutral: 'border-border bg-muted text-muted-foreground',
}

const orderTones: Record<OrderStatus, Tone> = {
  CREATED: 'neutral',
  INVENTORY_RESERVED: 'warn',
  PAYMENT_CHARGED: 'warn',
  CONFIRMED: 'ok',
  FAILED: 'bad',
  CANCELLED: 'bad',
}

const deliveryTones: Record<DeliveryStatus, Tone> = {
  PENDING: 'neutral',
  CREATED: 'neutral',
  PREPARING: 'warn',
  SHIPPED: 'info',
  IN_TRANSIT: 'info',
  DELIVERED: 'ok',
  FAILED: 'bad',
  CANCELLED: 'bad',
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

interface StatusBadgeProps {
  kind: 'order' | 'delivery' | 'stock' | 'availability'
  value: string
  className?: string
}

export function StatusBadge({ kind, value, className }: StatusBadgeProps) {
  const { t } = useTranslation()
  const tone =
    kind === 'order'
      ? (orderTones[value as OrderStatus] ?? 'neutral')
      : kind === 'delivery'
        ? (deliveryTones[value as DeliveryStatus] ?? 'neutral')
        : kind === 'availability'
          ? (availabilityTones[value as Availability] ?? 'neutral')
          : (stockTones[value as StockStatus] ?? 'neutral')
  return (
    <Badge variant="outline" className={cn('font-mono text-[11px] uppercase tracking-wide', toneClasses[tone], className)}>
      {t(`status.${kind}.${value}`, { defaultValue: value })}
    </Badge>
  )
}
