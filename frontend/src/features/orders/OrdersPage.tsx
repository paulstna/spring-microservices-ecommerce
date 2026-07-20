import { PackageIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useMyOrders } from '@/api/orders'
import { EmptyState } from '@/components/shared/EmptyState'
import { PaginationControls } from '@/components/shared/PaginationControls'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { ORDER_STATUSES, type OrderStatus } from '@/types/enums'
import { cn } from '@/lib/utils'

const ALL = 'ALL'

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

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <h1 className="text-xl font-semibold">{t('orders.title')}</h1>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="orders-status" className="text-xs text-muted-foreground">
            {t('orders.status')}
          </Label>
          <Select
            value={status ?? ALL}
            onValueChange={(v) => {
              setStatus(v === ALL ? undefined : (v as OrderStatus))
              setPage(0)
            }}
          >
            <SelectTrigger id="orders-status" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('common.all')}</SelectItem>
              {ORDER_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`status.order.${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="orders-from" className="text-xs text-muted-foreground">
            {t('orders.dateFrom')}
          </Label>
          <Input
            id="orders-from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value)
              setPage(0)
            }}
            className="w-40 font-mono text-xs"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="orders-to" className="text-xs text-muted-foreground">
            {t('orders.dateTo')}
          </Label>
          <Input
            id="orders-to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value)
              setPage(0)
            }}
            className="w-40 font-mono text-xs"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : !data || data.content.length === 0 ? (
        <EmptyState
          icon={PackageIcon}
          title={t('orders.empty')}
          body={t('orders.emptyBody')}
          action={
            <Button asChild variant="outline">
              <Link to="/products">{t('cart.emptyCta')}</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className={cn('flex flex-col gap-3', isPlaceholderData && 'opacity-60')}>
            {data.content.map((order) => (
              <Link
                key={order.orderId}
                to={`/orders/${order.orderId}`}
                className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    [ {order.orderId.slice(0, 8)}… ]
                  </span>
                  <StatusBadge kind="order" value={order.status} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">
                    {t('orders.placedOn')} {formatDateTime(order.createdAt)}
                  </span>
                  <span className="font-mono font-semibold text-deal">
                    {formatCurrency(order.totalAmount, order.currency)}
                  </span>
                </div>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {order.items.map((it) => it.productName).join(' · ')}
                </p>
              </Link>
            ))}
          </div>
          <PaginationControls page={data} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
