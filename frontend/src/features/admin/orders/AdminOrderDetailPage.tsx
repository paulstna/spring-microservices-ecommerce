import { ArrowLeftIcon, SlidersIcon, TruckIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { useAdminOrder, useForceOrderStatus } from '@/api/orders'
import { useUpdateDeliveryStatus } from '@/api/delivery'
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
import {
  DELIVERY_STATUSES,
  ORDER_FAILURE_REASONS,
  ORDER_STATUSES,
  type DeliveryStatus,
  type OrderFailureReason,
  type OrderStatus,
} from '@/types/enums'
import { OrderItemsCard, ShipmentCard, ShippingCard } from '@/features/orders/OrderDetailSections'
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
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="ghost" size="icon-sm" aria-label={t('common.back')}>
          <Link to="/admin/orders">
            <ArrowLeftIcon className="size-4" />
          </Link>
        </Button>
        <h1 className="text-lg font-semibold">{t('orders.order')}</h1>
        <span className="font-mono text-xs text-muted-foreground">[ {order.orderId} ]</span>
        <div className="ml-auto flex items-center gap-2">
          <StatusBadge kind="order" value={order.status} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>
          {t('admin.orders.user')}: <span className="font-mono text-xs">{order.userId}</span>
        </span>
        <span aria-hidden>·</span>
        <span>
          {t('orders.placedOn')} {formatDateTime(order.createdAt)}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <ForceStatusDialog orderId={order.orderId} current={order.status} />
        {(order.status === 'CONFIRMED' || order.shipmentInfo?.status) && (
          <UpdateDeliveryDialog
            orderId={order.orderId}
            current={order.shipmentInfo?.status ?? null}
          />
        )}
      </div>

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
        </div>
      </div>
    </div>
  )
}
