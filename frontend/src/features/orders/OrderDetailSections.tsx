import { TruckIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Separator } from '@/components/ui/separator'
import { formatCurrency, formatDate } from '@/lib/format'
import type { Order } from '@/types/order'

/** Sections shared by the shopper and admin order detail pages. */

export function OrderItemsCard({ order }: { order: Order }) {
  const { t } = useTranslation()
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <h2 className="mb-2 text-sm font-semibold">{t('orders.items')}</h2>
      <div className="divide-y divide-border">
        {order.items.map((it) => (
          <div key={it.productId} className="flex items-center justify-between py-2 text-sm">
            <span>
              {it.productName}{' '}
              <span className="font-mono text-xs text-muted-foreground">×{it.quantity}</span>
            </span>
            <span className="font-mono">{formatCurrency(it.subtotal, order.currency)}</span>
          </div>
        ))}
      </div>
      <Separator className="my-2" />
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{t('orders.total')}</span>
        <span className="font-mono text-lg font-bold text-deal">
          {formatCurrency(order.totalAmount, order.currency)}
        </span>
      </div>
    </div>
  )
}

export function ShippingCard({ order }: { order: Order }) {
  const { t } = useTranslation()
  return (
    <div className="rounded-lg border border-border bg-card p-4 text-sm">
      <h2 className="mb-2 text-sm font-semibold">{t('orders.shippingAddress')}</h2>
      <p>{order.recipientName}</p>
      <p className="text-muted-foreground">
        {order.street}, {order.city}
        {order.state ? `, ${order.state}` : ''} {order.postalCode}, {order.country}
      </p>
      <p className="mt-2 font-mono text-xs text-muted-foreground">
        {t('orders.paymentMethod')}: {order.paymentMethod}
      </p>
    </div>
  )
}

export function ShipmentCard({ order }: { order: Order }) {
  const { t } = useTranslation()
  const info = order.shipmentInfo
  return (
    <div className="rounded-lg border border-border bg-card p-4 text-sm">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <TruckIcon className="size-4 text-info" />
        {t('orders.shipment')}
      </h2>
      {!info?.status ? (
        <p className="text-muted-foreground">{t('orders.noShipmentYet')}</p>
      ) : (
        <dl className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">{t('orders.shipmentStatus')}</dt>
            <dd>
              <StatusBadge kind="delivery" value={info.status} />
            </dd>
          </div>
          {info.trackingNumber && (
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">{t('orders.tracking')}</dt>
              <dd className="font-mono text-xs">{info.trackingNumber}</dd>
            </div>
          )}
          {info.estimatedDeliveryDate && (
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">{t('orders.eta')}</dt>
              <dd className="font-mono text-xs">{formatDate(info.estimatedDeliveryDate)}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  )
}
