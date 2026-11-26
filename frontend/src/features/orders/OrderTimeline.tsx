import { useTranslation } from 'react-i18next'
import { ChargeLine, type ChargeStep } from '@/components/shared/ChargeLine'
import { formatDate, formatDateTime } from '@/lib/format'
import type { Order } from '@/types/order'
import type { OrderFailureReason } from '@/types/enums'

const SAGA = ['CREATED', 'INVENTORY_RESERVED', 'PAYMENT_CHARGED', 'CONFIRMED'] as const
const SHIPPING = ['SHIPPED', 'DELIVERED'] as const

/** Index of the saga step that failed, for each compensation reason. */
const failedAt: Record<OrderFailureReason, number> = {
  OUT_OF_STOCK: 1,
  PAYMENT_FAILED: 2,
  DELIVERY_FAILED: 3,
  SAGA_ERROR: 1,
}

/**
 * The order's whole journey (checkout saga, then the shipment) as one charge
 * line: where it is, what is next, and, if it failed, exactly which step broke.
 */
export function useOrderJourney(order: Order): ChargeStep[] {
  const { t } = useTranslation()
  const label = (key: string) => t(`journey.${key}`)
  const delivery = order.shipmentInfo?.status ?? null

  if (order.status === 'CANCELLED') {
    return [
      { key: 'CREATED', label: label('CREATED'), state: 'done', detail: formatDateTime(order.createdAt) },
      { key: 'CANCELLED', label: t('status.order.CANCELLED'), state: 'failed', detail: formatDateTime(order.updatedAt) },
    ]
  }

  if (order.status === 'FAILED' && (order.failureReason ?? 'SAGA_ERROR') === 'SAGA_ERROR') {
    // an internal error has no known stage: don't blame one
    return [
      { key: 'CREATED', label: label('CREATED'), state: 'done', detail: formatDateTime(order.createdAt) },
      { key: 'FAILED', label: t('status.order.FAILED'), state: 'failed', detail: t('status.failure.SAGA_ERROR') },
    ]
  }

  if (order.status === 'FAILED') {
    const at = failedAt[order.failureReason ?? 'SAGA_ERROR'] ?? 1
    // the failed step is named by what went wrong, not by the stage it never reached
    return SAGA.slice(0, at + 1).map((key, i) => ({
      key,
      label: i === at && order.failureReason ? t(`status.failure.${order.failureReason}`) : label(key),
      state: i < at ? 'done' : 'failed',
      detail: i === 0 ? formatDateTime(order.createdAt) : i === at ? t('journey.rolledBack') : undefined,
    }))
  }

  // forward progress: saga steps, then shipping
  const sagaIndex = SAGA.indexOf(order.status as (typeof SAGA)[number])
  let reached = sagaIndex // last completed step index across the 6-step line
  if (order.status === 'CONFIRMED') {
    if (delivery === 'SHIPPED' || delivery === 'IN_TRANSIT') reached = 4
    if (delivery === 'DELIVERED') reached = 5
  }
  const deliveryFailed = order.status === 'CONFIRMED' && (delivery === 'FAILED' || delivery === 'CANCELLED')
  const all = [...SAGA, ...SHIPPING]

  return all.map((key, i) => {
    let state: ChargeStep['state'] = i <= reached ? 'done' : i === reached + 1 ? 'current' : 'todo'
    let detail: string | undefined
    if (i === 0) detail = formatDateTime(order.createdAt)
    if (key === 'SHIPPED') {
      if (deliveryFailed) {
        state = 'failed'
        detail = t(`status.delivery.${delivery}`)
      } else if (state === 'current' && delivery) {
        detail = t(`orders.shipHeadline.${delivery}`)
      }
    }
    if (key === 'DELIVERED' && !deliveryFailed && order.shipmentInfo?.estimatedDeliveryDate && reached < 5) {
      detail = t('orders.etaShort', { date: formatDate(order.shipmentInfo.estimatedDeliveryDate) })
    }
    if (deliveryFailed && i > 4) state = 'todo'
    return { key, label: label(key), state, detail }
  })
}

export function OrderTimeline({ order }: { order: Order }) {
  const { t } = useTranslation()
  const steps = useOrderJourney(order)
  return <ChargeLine steps={steps} label={t('orders.timeline')} />
}
