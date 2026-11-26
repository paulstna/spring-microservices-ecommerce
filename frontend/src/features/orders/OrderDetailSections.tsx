import { CopyIcon, TruckIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatCurrency, formatDate } from '@/lib/format'
import type { Order } from '@/types/order'

/** Sections shared by the shopper and admin order detail pages. */

export function Panel({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function CopyCode({ value, label }: { value: string; label: string }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => toast.success(t('common.copied')))
      }}
      className="group inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-md font-mono text-xs text-foreground hover:underline"
      aria-label={t('common.copyLabel', { label })}
    >
      <span className="truncate">{value}</span>
      <CopyIcon className="size-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden />
    </button>
  )
}

export function OrderItemsCard({ order, linkProducts = true }: { order: Order; linkProducts?: boolean }) {
  const { t } = useTranslation()
  const units = order.items.reduce((s, it) => s + it.quantity, 0)
  return (
    <Panel title={`${t('orders.items')} (${units})`}>
      <ul className="flex flex-col divide-y divide-border text-sm">
        {order.items.map((it) => (
          <li key={it.productId} className="flex items-start justify-between gap-4 py-3 first:pt-0">
            <span className="min-w-0">
              {linkProducts ? (
                <Link to={`/products/${it.productId}`} className="line-clamp-2 font-medium hover:underline">
                  {it.productName}
                </Link>
              ) : (
                <span className="line-clamp-2 font-medium">{it.productName}</span>
              )}
              <span className="text-xs text-muted-foreground tabular">
                {it.quantity} × {formatCurrency(it.unitPrice, order.currency)}
              </span>
            </span>
            <span className="shrink-0 font-medium tabular">{formatCurrency(it.subtotal, order.currency)}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between border-t border-border pt-3">
        <span className="font-semibold">{t('orders.total')}</span>
        <span className="text-xl font-bold tracking-tight tabular">{formatCurrency(order.totalAmount, order.currency)}</span>
      </div>
    </Panel>
  )
}

export function ShippingCard({ order }: { order: Order }) {
  const { t } = useTranslation()
  return (
    <Panel title={t('orders.shippingAddress')}>
      <address className="text-sm leading-relaxed not-italic text-muted-foreground">
        <span className="block font-medium text-foreground">{order.recipientName}</span>
        {order.street}
        <br />
        {order.city}
        {order.state ? `, ${order.state}` : ''} {order.postalCode}, {order.country}
      </address>
      <p className="border-t border-border pt-3 text-sm">
        <span className="text-muted-foreground">{t('orders.paymentMethod')}: </span>
        {t(`paymentMethod.${order.paymentMethod}`, { defaultValue: order.paymentMethod })}
      </p>
    </Panel>
  )
}

export function ShipmentCard({ order }: { order: Order }) {
  const { t } = useTranslation()
  const info = order.shipmentInfo
  return (
    <Panel title={t('orders.shipment')} action={<TruckIcon className="size-5 text-muted-foreground" aria-hidden />}>
      {!info?.status ? (
        <p className="text-sm text-muted-foreground">
          {order.status === 'FAILED' || order.status === 'CANCELLED'
            ? t('orders.noShipmentFailed')
            : t('orders.noShipmentYet')}
        </p>
      ) : (
        <dl className="flex flex-col gap-2.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">{t('orders.shipmentStatus')}</dt>
            <dd>
              <StatusBadge kind="delivery" value={info.status} />
            </dd>
          </div>
          {info.trackingNumber && (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">{t('orders.tracking')}</dt>
              <dd className="min-w-0">
                <CopyCode value={info.trackingNumber} label={t('orders.tracking')} />
              </dd>
            </div>
          )}
          {info.estimatedDeliveryDate && (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">{t('orders.eta')}</dt>
              <dd className="font-medium">{formatDate(info.estimatedDeliveryDate)}</dd>
            </div>
          )}
        </dl>
      )}
    </Panel>
  )
}
