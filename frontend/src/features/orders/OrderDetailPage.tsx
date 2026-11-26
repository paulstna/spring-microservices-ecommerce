import { BanIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { useCancelOrder, useOrder } from '@/api/orders'
import { Breadcrumbs } from '@/components/shared/Breadcrumbs'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { NotFoundPage } from '@/components/shared/NotFoundPage'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import { shortOrderId } from '@/lib/labels'
import { CopyCode, OrderItemsCard, ShipmentCard, ShippingCard } from './OrderDetailSections'
import { OrderFailureNotice } from './OrderFailureNotice'
import { OrderTimeline } from './OrderTimeline'

const CANCELLABLE = new Set(['CREATED', 'INVENTORY_RESERVED', 'PAYMENT_CHARGED', 'CONFIRMED'])

export function OrderDetailPage() {
  const { t } = useTranslation()
  const { orderId } = useParams<{ orderId: string }>()
  const cancelOrder = useCancelOrder()
  // the shipment progresses asynchronously after checkout — keep it fresh
  const { data: order, isLoading, isError } = useOrder(orderId, { refetchInterval: 30_000 })

  if (isLoading) return <FullPageSpinner />
  if (isError || !order) return <NotFoundPage />

  const canCancel = CANCELLABLE.has(order.status)

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: t('nav.account'), to: '/account/profile' },
          { label: t('nav.orders'), to: '/orders' },
          { label: `#${shortOrderId(order.orderId)}` },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">
              {t('orders.order')} #{shortOrderId(order.orderId)}
            </h1>
            <StatusBadge kind="order" value={order.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {t('orders.placedOn')} {formatDateTime(order.createdAt)} ·{' '}
            <CopyCode value={order.orderId} label={t('orders.orderId')} />
          </p>
        </div>
        {canCancel && (
          <ConfirmDialog
            trigger={
              <Button variant="outline" disabled={cancelOrder.isPending}>
                <BanIcon />
                {t('orders.cancel')}
              </Button>
            }
            title={t('orders.cancelConfirmTitle')}
            body={t('orders.cancelConfirmBody')}
            confirmLabel={t('orders.cancel')}
            destructive
            onConfirm={() => cancelOrder.mutate(order.orderId)}
          />
        )}
      </div>

      {order.status === 'FAILED' && (
        <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <OrderFailureNotice
            reason={order.failureReason}
            orderId={order.orderId}
            variant="inline"
            showDetailLink={false}
          />
        </section>
      )}

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6" aria-labelledby="journey">
        <h2 id="journey" className="mb-5 text-base font-semibold">
          {order.status === 'FAILED' ? t('failure.whatHappened') : t('orders.timeline')}
        </h2>
        <OrderTimeline order={order} />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
        <OrderItemsCard order={order} />
        <div className="flex flex-col gap-6">
          <ShipmentCard order={order} />
          <ShippingCard order={order} />
        </div>
      </div>
    </div>
  )
}
