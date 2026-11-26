import { CheckIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { useOrder } from '@/api/orders'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { NotFoundPage } from '@/components/shared/NotFoundPage'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { OrderItemsCard } from '@/features/orders/OrderDetailSections'
import { OrderFailureNotice } from '@/features/orders/OrderFailureNotice'
import { OrderTimeline } from '@/features/orders/OrderTimeline'
import { shortOrderId } from '@/lib/labels'

export function CheckoutResultPage() {
  const { t } = useTranslation()
  const { orderId } = useParams<{ orderId: string }>()
  const { data: order, isLoading, isError } = useOrder(orderId)

  if (isLoading) return <FullPageSpinner />
  if (isError || !order) return <NotFoundPage />

  const confirmed = order.status === 'CONFIRMED'
  const failed = order.status === 'FAILED'

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      {failed ? (
        <section className="rounded-xl border border-border bg-card p-6 sm:p-8" aria-live="polite">
          <OrderFailureNotice reason={order.failureReason} orderId={order.orderId} />
        </section>
      ) : (
        <section
          className="flex flex-col items-center gap-4 rounded-xl border border-border bg-card px-6 py-10 text-center"
          aria-live="polite"
        >
          {confirmed ? (
            <span className="flex size-14 items-center justify-center rounded-full bg-ok">
              <CheckIcon className="size-7 text-on-state" strokeWidth={3} aria-hidden />
            </span>
          ) : (
            <StatusBadge kind="order" value={order.status} />
          )}
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold sm:text-3xl">
              {confirmed ? t('checkout.successTitle') : t('checkout.pendingTitle')}
            </h1>
            <p className="mx-auto max-w-md text-muted-foreground">
              {confirmed ? t('checkout.successBody') : t('checkout.pendingBody')}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('orders.order')} <span className="font-semibold text-foreground">#{shortOrderId(order.orderId)}</span>
            </p>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link to={`/orders/${order.orderId}`}>{t('checkout.trackOrder')}</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/products">{t('checkout.backToCatalog')}</Link>
            </Button>
          </div>
        </section>
      )}

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6" aria-labelledby="result-journey">
        <h2 id="result-journey" className="mb-5 text-base font-semibold">
          {failed ? t('failure.whatHappened') : t('orders.timeline')}
        </h2>
        <OrderTimeline order={order} />
      </section>

      <OrderItemsCard order={order} />
    </div>
  )
}
