import { ChevronRightIcon, PackageIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useMyOrders } from '@/api/orders'
import { Breadcrumbs } from '@/components/shared/Breadcrumbs'
import { EmptyState } from '@/components/shared/EmptyState'
import { PaginationControls } from '@/components/shared/PaginationControls'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ORDER_STATUSES, type OrderStatus } from '@/types/enums'
import type { Order } from '@/types/order'
import { shortOrderId } from '@/lib/labels'

const ALL = 'ALL'

/** One plain-language line on where the order is, under the badge. */
function useOrderHeadline(order: Order): string {
  const { t } = useTranslation()
  if (order.status === 'FAILED') {
    return order.failureReason ? t(`status.failure.${order.failureReason}`) : t('status.order.FAILED')
  }
  const delivery = order.shipmentInfo?.status
  if (order.status === 'CONFIRMED' && delivery) return t(`orders.shipHeadline.${delivery}`, { defaultValue: '' })
  return t(`orders.headline.${order.status}`, { defaultValue: '' })
}

function OrderRow({ order }: { order: Order }) {
  const { t } = useTranslation()
  const headline = useOrderHeadline(order)
  const units = order.items.reduce((s, it) => s + it.quantity, 0)
  return (
    <li>
      <Link
        to={`/orders/${order.orderId}`}
        className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 border-b border-border bg-muted/50 px-5 py-3 text-sm sm:flex sm:flex-wrap sm:items-center">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">{t('orders.placedOnShort')}</span>
            <span className="font-medium">{formatDate(order.createdAt)}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">{t('orders.total')}</span>
            <span className="font-semibold tabular">{formatCurrency(order.totalAmount, order.currency)}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">{t('orders.order')}</span>
            <span className="font-medium">#{shortOrderId(order.orderId)}</span>
          </div>
          <span className="col-span-2 sm:ml-auto">
            <StatusBadge kind="order" value={order.status} />
          </span>
        </div>
        <div className="flex items-center gap-4 px-5 py-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {headline && <p className="text-[0.9375rem] font-semibold">{headline}</p>}
            <p className="line-clamp-1 text-sm text-muted-foreground">
              {t('cart.units', { count: units })} · {order.items.map((it) => it.productName).join(', ')}
            </p>
          </div>
          <span className="hidden items-center gap-1 text-sm font-semibold sm:flex">
            {t('orders.viewDetail')}
            <ChevronRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
          <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground sm:hidden" aria-hidden />
        </div>
      </Link>
    </li>
  )
}

export function OrdersPage() {
  const { t } = useTranslation()
  const [status, setStatus] = useState<OrderStatus | undefined>(undefined)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(0)
  const { data, isLoading, isPlaceholderData } = useMyOrders({
    status,
    from: from || undefined,
    to: to || undefined,
    page,
    size: 10,
    sort: 'createdAt,desc',
  })
  const filtered = status !== undefined || from !== '' || to !== ''
  const rangeInvalid = from !== '' && to !== '' && from > to
  const reset = () => {
    setStatus(undefined)
    setFrom('')
    setTo('')
    setPage(0)
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Breadcrumbs items={[{ label: t('nav.account'), to: '/account/profile' }, { label: t('nav.orders') }]} />
      <h1 className="text-2xl font-bold">{t('orders.title')}</h1>

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="orders-status">{t('orders.status')}</Label>
          <Select
            value={status ?? ALL}
            onValueChange={(v) => {
              setStatus(v === ALL ? undefined : (v as OrderStatus))
              setPage(0)
            }}
          >
            <SelectTrigger id="orders-status" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('orders.allStatuses')}</SelectItem>
              {ORDER_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`status.order.${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="orders-from">{t('orders.dateFrom')}</Label>
          <Input
            id="orders-from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => {
              setFrom(e.target.value)
              setPage(0)
            }}
            className="w-44"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="orders-to">{t('orders.dateTo')}</Label>
          <Input
            id="orders-to"
            type="date"
            value={to}
            min={from || undefined}
            aria-invalid={rangeInvalid || undefined}
            onChange={(e) => {
              setTo(e.target.value)
              setPage(0)
            }}
            className="w-44"
          />
        </div>
        {filtered && (
          <Button variant="ghost" onClick={reset}>
            {t('catalog.clearFilters')}
          </Button>
        )}
        {rangeInvalid && (
          <p role="alert" className="w-full text-sm text-destructive">
            {t('orders.rangeInvalid')}
          </p>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-4" aria-busy>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : !data || data.content.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={PackageIcon}
            title={t('orders.noMatches')}
            body={t('orders.noMatchesBody')}
            action={<Button onClick={reset}>{t('catalog.clearFilters')}</Button>}
          />
        ) : (
          <EmptyState
            icon={PackageIcon}
            title={t('orders.empty')}
            body={t('orders.emptyBody')}
            action={
              <Button asChild>
                <Link to="/products">{t('cart.emptyCta')}</Link>
              </Button>
            }
          />
        )
      ) : (
        <>
          <ul className={cn('flex flex-col gap-4 transition-opacity', isPlaceholderData && 'opacity-50')} aria-busy={isPlaceholderData}>
            {data.content.map((order) => (
              <OrderRow key={order.orderId} order={order} />
            ))}
          </ul>
          <PaginationControls page={data} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
