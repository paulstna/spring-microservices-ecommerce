import { ArrowLeftIcon, BanIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { useCancelOrder, useOrder } from '@/api/orders'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { NotFoundPage } from '@/components/shared/NotFoundPage'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import { OrderTimeline } from './OrderTimeline'
import { OrderItemsCard, ShipmentCard, ShippingCard } from './OrderDetailSections'

const CANCELLABLE = new Set(['CREATED', 'INVENTORY_RESERVED', 'PAYMENT_CHARGED', 'CONFIRMED'])

export function OrderDetailPage() {
  const { t } = useTranslation()
  const { orderId } = useParams<{ orderId: string }>()
  const cancelOrder = useCancelOrder()
  // the shipment progresses asynchronously after checkout — keep it fresh
  const { data: order, isLoading, isError } = useOrder(orderId, { refetchInterval: 30_000 })

  if (isLoading) return <FullPageSpinner />
  if (isError || !order) return <NotFoundPage />

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="icon-sm" aria-label={t('common.back')}>
          <Link to="/orders">
            <ArrowLeftIcon className="size-4" />
          </Link>
        </Button>
        <h1 className="text-lg font-semibold">{t('orders.order')}</h1>
        <span className="font-mono text-xs text-muted-foreground">[ {order.orderId} ]</span>
        <div className="ml-auto">
          <StatusBadge kind="order" value={order.status} />
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        {t('orders.placedOn')} {formatDateTime(order.createdAt)}
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">{t('orders.timeline')}</h2>
            <OrderTimeline order={order} />
          </div>
          <ShipmentCard order={order} />
        </div>
        <div className="flex flex-col gap-4">
          <OrderItemsCard order={order} />
          <ShippingCard order={order} />
          {CANCELLABLE.has(order.status) && (
            <ConfirmDialog
              trigger={
                <Button variant="outline" className="text-destructive" disabled={cancelOrder.isPending}>
                  <BanIcon className="size-4" />
                  {t('orders.cancel')}
                </Button>
              }
              title={t('orders.cancelConfirmTitle')}
              body={t('orders.cancelConfirmBody')}
              destructive
              onConfirm={() => cancelOrder.mutate(order.orderId)}
            />
          )}
        </div>
      </div>
    </div>
  )
}
