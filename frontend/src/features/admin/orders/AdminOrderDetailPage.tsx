import { SlidersIcon, TruckIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { useAdminOrder, useForceOrderStatus } from '@/api/orders'
import { useUpdateDeliveryStatus } from '@/api/delivery'
import { Breadcrumbs } from '@/components/shared/Breadcrumbs'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { NotFoundPage } from '@/components/shared/NotFoundPage'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { formatDateTime } from '@/lib/format'
import { shortOrderId } from '@/lib/labels'
import {
  DELIVERY_STATUSES,
  ORDER_FAILURE_REASONS,
  ORDER_STATUSES,
  type DeliveryStatus,
  type OrderFailureReason,
  type OrderStatus,
} from '@/types/enums'
import { CopyCode, OrderItemsCard, ShipmentCard, ShippingCard } from '@/features/orders/OrderDetailSections'
import { OrderTimeline } from '@/features/orders/OrderTimeline'

function ForceStatusDialog({ orderId, current }: { orderId: string; current: OrderStatus }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<OrderStatus>(current)
  const [failureReason, setFailureReason] = useState<OrderFailureReason>('SAGA_ERROR')
  const force = useForceOrderStatus()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <SlidersIcon className="size-4" />
          {t('admin.orders.forceStatus')}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('admin.orders.forceStatus')}</DialogTitle>
          <DialogDescription>{t('admin.orders.forceStatusBody')}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <Select value={status} onValueChange={(v) => setStatus(v as OrderStatus)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORDER_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`status.order.${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {status === 'FAILED' && (
            <Select
              value={failureReason}
              onValueChange={(v) => setFailureReason(v as OrderFailureReason)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ORDER_FAILURE_REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {t(`status.failure.${r}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            disabled={force.isPending}
            onClick={() =>
              force.mutate(
                {
                  orderId,
                  body: { status, failureReason: status === 'FAILED' ? failureReason : undefined },
                },
                { onSuccess: () => setOpen(false) },
              )
            }
          >
            {force.isPending && <Spinner className="size-4" />}
            {t('common.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function UpdateDeliveryDialog({ orderId, current }: { orderId: string; current: string | null }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<DeliveryStatus>(
    (current as DeliveryStatus | null) ?? 'PREPARING',
  )
  const update = useUpdateDeliveryStatus()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <TruckIcon className="size-4" />
          {t('admin.orders.updateDelivery')}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('admin.orders.updateDelivery')}</DialogTitle>
          <DialogDescription>{t('admin.orders.updateDeliveryBody')}</DialogDescription>
        </DialogHeader>
        <Select value={status} onValueChange={(v) => setStatus(v as DeliveryStatus)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DELIVERY_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`status.delivery.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            disabled={update.isPending}
            onClick={() =>
              update.mutate({ orderId, status }, { onSuccess: () => setOpen(false) })
            }
          >
            {update.isPending && <Spinner className="size-4" />}
            {t('common.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function AdminOrderDetailPage() {
  const { t } = useTranslation()
  const { orderId } = useParams<{ orderId: string }>()
  const { data: order, isLoading, isError } = useAdminOrder(orderId)

  if (isLoading) return <FullPageSpinner />
  if (isError || !order) return <NotFoundPage />

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: t('admin.navOrders'), to: '/admin/orders' },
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
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>
              {t('orders.placedOn')} {formatDateTime(order.createdAt)}
            </span>
            <span aria-hidden>·</span>
            <CopyCode value={order.orderId} label={t('orders.orderId')} />
            <span aria-hidden>·</span>
            <span className="flex items-center gap-1.5">
              {t('admin.orders.user')}: <CopyCode value={order.userId} label={t('admin.orders.user')} />
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(order.status === 'CONFIRMED' || order.shipmentInfo?.status) && (
            <UpdateDeliveryDialog orderId={order.orderId} current={order.shipmentInfo?.status ?? null} />
          )}
          <ForceStatusDialog orderId={order.orderId} current={order.status} />
        </div>
      </div>

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6" aria-labelledby="admin-journey">
        <h2 id="admin-journey" className="mb-5 text-base font-semibold">
          {t('orders.timeline')}
        </h2>
        <OrderTimeline order={order} />
        {order.status === 'FAILED' && order.failureReason && (
          <p className="mt-5 rounded-lg bg-warn/10 px-4 py-3 text-sm">
            <span className="font-semibold">{t('orders.failureReasonLabel')}:</span>{' '}
            {t(`status.failure.${order.failureReason}`)}
          </p>
        )}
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
