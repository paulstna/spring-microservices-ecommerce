import { ShoppingBagIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { useAdminOrders } from '@/api/orders'
import { EmptyState } from '@/components/shared/EmptyState'
import { PaginationControls } from '@/components/shared/PaginationControls'
import { StatusBadge } from '@/components/shared/StatusBadge'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { shortOrderId } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { ORDER_STATUSES, type OrderStatus } from '@/types/enums'

const ALL = 'ALL'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function AdminOrdersPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const status = (searchParams.get('status') as OrderStatus | null) ?? undefined
  const [userId, setUserId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(0)

  const { data, isLoading, isPlaceholderData } = useAdminOrders({
    status,
    userId: UUID_RE.test(userId) ? userId : undefined,
    from: from || undefined,
    to: to || undefined,
    page,
    size: 15,
    sort: 'createdAt,desc',
  })

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t('admin.orders.title')}</h1>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-status" className="text-xs text-muted-foreground">
            {t('orders.status')}
          </Label>
          <Select
            value={status ?? ALL}
            onValueChange={(v) => {
              setSearchParams(v === ALL ? {} : { status: v })
              setPage(0)
            }}
          >
            <SelectTrigger id="filter-status" className="w-44">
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
          <Label htmlFor="filter-user" className="text-xs text-muted-foreground">
            {t('admin.orders.userIdFilter')}
          </Label>
          <Input
            id="filter-user"
            value={userId}
            onChange={(e) => {
              setUserId(e.target.value.trim())
              setPage(0)
            }}
            placeholder={t('admin.orders.userIdPlaceholder')}
            className="w-80 font-mono text-xs"
          />
          {userId !== '' && !UUID_RE.test(userId) && (
            <span className="text-[11px] text-muted-foreground">{t('admin.orders.userIdHint')}</span>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-from" className="text-xs text-muted-foreground">
            {t('orders.dateFrom')}
          </Label>
          <Input
            id="filter-from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value)
              setPage(0)
            }}
            className="w-44"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-to" className="text-xs text-muted-foreground">
            {t('orders.dateTo')}
          </Label>
          <Input
            id="filter-to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value)
              setPage(0)
            }}
            className="w-44"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : !data || data.content.length === 0 ? (
        <EmptyState icon={ShoppingBagIcon} title={t('orders.empty')} />
      ) : (
        <>
          <div className={cn('overflow-x-auto rounded-xl border border-border bg-card transition-opacity', isPlaceholderData && 'opacity-50')}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('orders.order')}</TableHead>
                  <TableHead>{t('admin.orders.user')}</TableHead>
                  <TableHead>{t('orders.placedOn')}</TableHead>
                  <TableHead>{t('orders.status')}</TableHead>
                  <TableHead className="text-right">{t('orders.total')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.content.map((order) => (
                  <TableRow key={order.orderId}>
                    <TableCell>
                      <Link
                        to={`/admin/orders/${order.orderId}`}
                        className="font-semibold underline-offset-4 hover:underline"
                      >
                        #{shortOrderId(order.orderId)}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {order.userId.slice(0, 13)}…
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDateTime(order.createdAt)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge kind="order" value={order.status} />
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular">
                      {formatCurrency(order.totalAmount, order.currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PaginationControls page={data} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
