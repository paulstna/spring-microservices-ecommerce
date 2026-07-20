import { CheckCircle2Icon, XCircleIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { useOrder } from '@/api/orders'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { NotFoundPage } from '@/components/shared/NotFoundPage'

export function CheckoutResultPage() {
  const { t } = useTranslation()
  const { orderId } = useParams<{ orderId: string }>()
  const { data: order, isLoading, isError } = useOrder(orderId)

  if (isLoading) return <FullPageSpinner />
  if (isError || !order) return <NotFoundPage />

  const confirmed = order.status === 'CONFIRMED'
  const failed = order.status === 'FAILED'

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-10 text-center">
      {confirmed ? (
        <>
          <span className="chamfer-sm bg-ok/15 p-5">
            <CheckCircle2Icon className="size-12 text-ok" />
          </span>
          <h1 className="text-2xl font-bold">{t('checkout.successTitle')}</h1>
          <p className="text-sm text-muted-foreground">{t('checkout.successBody')}</p>
          <p className="font-mono text-xs text-muted-foreground">[ {order.orderId} ]</p>
        </>
      ) : failed ? (
        <>
          <span className="chamfer-sm bg-destructive/15 p-5">
            <XCircleIcon className="size-12 text-destructive" />
          </span>
          <h1 className="text-2xl font-bold">{t('checkout.failedTitle')}</h1>
          {order.failureReason && (
            <p className="max-w-md text-sm text-muted-foreground">
              {t(`checkout.failure.${order.failureReason}`)}
            </p>
          )}
        </>
      ) : (
        <>
          <StatusBadge kind="order" value={order.status} />
          <p className="font-mono text-xs text-muted-foreground">[ {order.orderId} ]</p>
        </>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {confirmed && (
          <Button asChild>
            <Link to={`/orders/${order.orderId}`}>{t('checkout.viewOrder')}</Link>
          </Button>
        )}
        {failed && (
          <Button asChild>
            <Link to="/cart">{t('checkout.backToCart')}</Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link to="/products">{t('checkout.backToCatalog')}</Link>
        </Button>
      </div>
    </div>
  )
}
