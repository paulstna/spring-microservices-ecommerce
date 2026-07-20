import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { DeliveryStatus, OrderStatus, StockStatus } from '@/types/enums'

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

interface StatusBadgeProps {
  kind: 'order' | 'delivery' | 'stock'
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
        : (stockTones[value as StockStatus] ?? 'neutral')
  return (
    <Badge variant="outline" className={cn('font-mono text-[11px] uppercase tracking-wide', toneClasses[tone], className)}>
      {t(`status.${kind}.${value}`, { defaultValue: value })}
    </Badge>
  )
}
