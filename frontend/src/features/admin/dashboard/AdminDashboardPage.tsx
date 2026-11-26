import { AlertTriangleIcon, ArrowRightIcon, CheckCircle2Icon, ClockIcon, PackageMinusIcon, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useKcUsersCount } from '@/api/admin-users'
import { useInventoryOverview } from '@/api/inventory'
import { useAdminOrders, useAdminOrderStats } from '@/api/orders'
import { useAdminProducts } from '@/api/products'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { shortOrderId } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '@/types/enums'

const LOW_STOCK_THRESHOLD = 5
const PENDING_STATUSES = ['CREATED', 'INVENTORY_RESERVED', 'PAYMENT_CHARGED'] as const

function Bar({ className }: { className?: string }) {
  return <div className={cn('h-4 animate-pulse rounded bg-muted', className)} aria-hidden />
}

/** "Needs attention" tiles: quiet when zero, loud (with the action) when not. */
function Attention({
  icon: Icon,
  label,
  value,
  to,
  action,
  tone,
}: {
  icon: LucideIcon
  label: string
  value: number | undefined
  to: string
  action: string
  tone: 'bad' | 'warn'
}) {
  const { t } = useTranslation()
  const hot = (value ?? 0) > 0
  return (
    <Link
      to={to}
      className={cn(
        'group flex items-center gap-4 rounded-xl border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        hot
          ? tone === 'bad'
            ? 'border-destructive/30 bg-destructive/[0.05] hover:border-destructive/60'
            : 'border-warn/30 bg-warn/[0.06] hover:border-warn/60'
          : 'border-border bg-card hover:border-foreground/30',
      )}
    >
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-lg',
          hot ? (tone === 'bad' ? 'bg-destructive/10 text-destructive' : 'bg-warn/12 text-warn') : 'bg-ok/10 text-ok',
        )}
      >
        {hot ? <Icon className="size-5" aria-hidden /> : <CheckCircle2Icon className="size-5" aria-hidden />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm text-muted-foreground">{label}</span>
        {value === undefined ? (
          <Bar className="mt-1 h-6 w-12" />
        ) : (
          <span className="text-2xl font-bold tracking-tight tabular">{value}</span>
        )}
      </span>
      <span className="hidden items-center gap-1 text-sm font-semibold whitespace-nowrap sm:flex">
        {hot ? action : t('admin.dashboard.allGood')}
        <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  )
}

const OUTCOME_ORDER: { key: 'CONFIRMED' | 'PENDING' | 'FAILED' | 'CANCELLED'; color: string }[] = [
  { key: 'CONFIRMED', color: 'bg-ok' },
  { key: 'PENDING', color: 'bg-warn' },
  { key: 'FAILED', color: 'bg-destructive' },
  { key: 'CANCELLED', color: 'bg-muted-foreground/50' },
]

function OrderOutcomes({ byStatus, total }: { byStatus: Partial<Record<OrderStatus, number>>; total: number }) {
  const { t } = useTranslation()
  const values = {
    CONFIRMED: byStatus.CONFIRMED ?? 0,
    PENDING: PENDING_STATUSES.reduce((s, k) => s + (byStatus[k] ?? 0), 0),
    FAILED: byStatus.FAILED ?? 0,
    CANCELLED: byStatus.CANCELLED ?? 0,
  }
  const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={t('admin.dashboard.outcomes')}>
        {OUTCOME_ORDER.map(({ key, color }) =>
          values[key] > 0 ? <span key={key} className={color} style={{ width: `${pct(values[key])}%` }} /> : null,
        )}
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {OUTCOME_ORDER.map(({ key, color }) => (
          <div key={key} className="flex flex-col gap-0.5">
            <dt className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className={cn('size-2.5 rounded-sm', color)} aria-hidden />
              {t(`admin.dashboard.outcome.${key}`)}
            </dt>
            <dd className="text-lg font-semibold tabular">
              {values[key]} <span className="text-sm font-normal text-muted-foreground">({pct(values[key]).toFixed(0)} %)</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function AdminDashboardPage() {
  const { t } = useTranslation()
  const stats = useAdminOrderStats()
  const products = useAdminProducts({ page: 0, size: 1 })
  const lowStock = useInventoryOverview({ lowStock: LOW_STOCK_THRESHOLD, page: 0, size: 1 })
  const usersCount = useKcUsersCount()
  const recentOrders = useAdminOrders({ page: 0, size: 6, sort: 'createdAt,desc' })

  const byStatus = stats.data?.ordersByStatus
  const pending = byStatus ? PENDING_STATUSES.reduce((sum, s) => sum + (byStatus[s] ?? 0), 0) : undefined
  const confirmed = byStatus?.CONFIRMED ?? 0
  const avgTicket = stats.data && confirmed > 0 ? stats.data.totalRevenue / confirmed : null

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">{t('admin.navDashboard')}</h1>
        <p className="text-sm text-muted-foreground">{t('admin.dashboard.subtitle')}</p>
      </div>

      <section aria-labelledby="attention" className="flex flex-col gap-3">
        <h2 id="attention" className="text-base font-semibold">
          {t('admin.dashboard.needsAttention')}
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          <Attention
            icon={AlertTriangleIcon}
            tone="bad"
            label={t('admin.dashboard.failedOrders')}
            value={byStatus ? (byStatus.FAILED ?? 0) : undefined}
            to="/admin/orders?status=FAILED"
            action={t('admin.dashboard.review')}
          />
          <Attention
            icon={ClockIcon}
            tone="warn"
            label={t('admin.dashboard.pendingOrders')}
            value={pending}
            to="/admin/orders"
            action={t('admin.dashboard.review')}
          />
          <Attention
            icon={PackageMinusIcon}
            tone="warn"
            label={t('admin.dashboard.lowStock')}
            value={lowStock.data?.totalElements}
            to="/admin/inventory?lowStock=true"
            action={t('admin.dashboard.restock')}
          />
        </div>
      </section>

      <section aria-labelledby="sales" className="flex flex-col gap-3">
        <h2 id="sales" className="text-base font-semibold">
          {t('admin.dashboard.sales')}
        </h2>
        <div className="grid gap-4 xl:grid-cols-[1fr_1.2fr]">
          <dl className="grid grid-cols-2 divide-border rounded-xl border border-border bg-card [&>div]:p-5 [&>div:nth-child(-n+2)]:border-b [&>div:nth-child(odd)]:border-r">
            <div className="flex flex-col gap-1">
              <dt className="text-sm text-muted-foreground">{t('admin.dashboard.revenue')}</dt>
              <dd className="text-2xl font-bold tracking-tight tabular">
                {stats.data ? formatCurrency(stats.data.totalRevenue) : <Bar className="h-7 w-32" />}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-sm text-muted-foreground">{t('admin.dashboard.avgTicket')}</dt>
              <dd className="text-2xl font-bold tracking-tight tabular">
                {stats.data ? (avgTicket != null ? formatCurrency(avgTicket) : '—') : <Bar className="h-7 w-24" />}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-sm text-muted-foreground">{t('admin.dashboard.totalProducts')}</dt>
              <dd className="text-xl font-semibold tabular">
                {products.data ? (
                  <Link to="/admin/products" className="hover:underline">
                    {products.data.totalElements}
                  </Link>
                ) : (
                  <Bar className="h-6 w-10" />
                )}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-sm text-muted-foreground">{t('admin.dashboard.registeredUsers')}</dt>
              <dd className="text-xl font-semibold tabular">
                {usersCount.data !== undefined ? (
                  <Link to="/admin/users" className="hover:underline">
                    {usersCount.data}
                  </Link>
                ) : (
                  <Bar className="h-6 w-10" />
                )}
              </dd>
            </div>
          </dl>
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-sm font-semibold">{t('admin.dashboard.outcomes')}</h3>
              <span className="text-sm text-muted-foreground tabular">
                {stats.data ? t('admin.dashboard.ofOrders', { count: stats.data.totalOrders }) : ''}
              </span>
            </div>
            {stats.data && byStatus ? (
              <OrderOutcomes byStatus={byStatus} total={stats.data.totalOrders} />
            ) : (
              <Bar className="h-20" />
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="flex flex-col gap-3" aria-labelledby="top-products">
          <h2 id="top-products" className="text-base font-semibold">
            {t('admin.dashboard.topProducts')}
          </h2>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {stats.isLoading ? (
              <div className="flex flex-col gap-3 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Bar key={i} className="h-6" />
                ))}
              </div>
            ) : !stats.data || stats.data.topProducts.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">{t('admin.dashboard.noSales')}</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="hidden w-8 sm:table-cell">#</TableHead>
                    <TableHead>{t('admin.inventory.product')}</TableHead>
                    <TableHead className="text-right">{t('admin.dashboard.unitsSold')}</TableHead>
                    <TableHead className="text-right">{t('admin.dashboard.revenue')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.data.topProducts.map((p, i) => (
                    <TableRow key={p.productId}>
                      <TableCell className="hidden text-muted-foreground tabular sm:table-cell">{i + 1}</TableCell>
                      <TableCell className="max-w-0 w-full">
                        <Link to={`/products/${p.productId}`} className="block truncate font-medium hover:underline">
                          {p.productName}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right tabular">{p.unitsSold}</TableCell>
                      <TableCell className="text-right font-medium tabular">{formatCurrency(p.revenue)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-3" aria-labelledby="recent-orders">
          <div className="flex items-baseline justify-between">
            <h2 id="recent-orders" className="text-base font-semibold">
              {t('admin.dashboard.recentOrders')}
            </h2>
            <Link to="/admin/orders" className="text-sm font-semibold hover:underline">
              {t('common.viewAll')}
            </Link>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {recentOrders.isLoading ? (
              <div className="flex flex-col gap-3 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Bar key={i} className="h-6" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('orders.order')}</TableHead>
                    <TableHead className="hidden md:table-cell">{t('orders.placedOnShort')}</TableHead>
                    <TableHead>{t('orders.status')}</TableHead>
                    <TableHead className="text-right">{t('orders.total')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.data?.content.map((order) => (
                    <TableRow key={order.orderId}>
                      <TableCell>
                        <Link to={`/admin/orders/${order.orderId}`} className="font-medium hover:underline">
                          #{shortOrderId(order.orderId)}
                        </Link>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">{formatDateTime(order.createdAt)}</TableCell>
                      <TableCell>
                        <StatusBadge kind="order" value={order.status} />
                      </TableCell>
                      <TableCell className="text-right font-medium tabular">
                        {formatCurrency(order.totalAmount, order.currency)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
