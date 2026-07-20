import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAdminOrders, useAdminOrderStats } from '@/api/orders'
import { useAdminProducts } from '@/api/products'
import { useInventoryOverview } from '@/api/inventory'
import { useKcUsersCount } from '@/api/admin-users'
import { StatusBadge } from '@/components/shared/StatusBadge'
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
import { cn } from '@/lib/utils'

const LOW_STOCK_THRESHOLD = 5
const PENDING_STATUSES = ['CREATED', 'INVENTORY_RESERVED', 'PAYMENT_CHARGED'] as const

function Stat({
  label,
  value,
  to,
  tone,
}: {
  label: string
  value: string | number | undefined
  to: string
  tone?: 'deal' | 'ok' | 'bad'
}) {
  return (
    <Link
      to={to}
      className="chamfer-sm flex flex-col gap-1 border border-border bg-card p-4 transition-colors hover:border-primary/50"
    >
      <span className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">
        {label}
      </span>
      {value === undefined ? (
        <Skeleton className="h-8 w-16" />
      ) : (
        <span
          className={cn(
            'font-mono text-2xl font-bold',
            tone === 'deal' && 'text-deal',
            tone === 'ok' && 'text-ok',
            tone === 'bad' && 'text-destructive',
          )}
        >
          {value}
        </span>
      )}
    </Link>
  )
}

export function AdminDashboardPage() {
  const { t } = useTranslation()
  const stats = useAdminOrderStats()
  const products = useAdminProducts({ page: 0, size: 1 })
  const lowStock = useInventoryOverview({ lowStock: LOW_STOCK_THRESHOLD, page: 0, size: 1 })
  const usersCount = useKcUsersCount()
  const recentOrders = useAdminOrders({ page: 0, size: 5, sort: 'createdAt,desc' })

  const byStatus = stats.data?.ordersByStatus
  const pending = byStatus
    ? PENDING_STATUSES.reduce((sum, s) => sum + (byStatus[s] ?? 0), 0)
    : undefined

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">{t('admin.navDashboard')}</h1>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label={t('admin.dashboard.revenue')}
          value={stats.data ? formatCurrency(stats.data.totalRevenue) : undefined}
          to="/admin/orders?status=CONFIRMED"
          tone="deal"
        />
        <Stat
          label={t('admin.dashboard.totalOrders')}
          value={stats.data?.totalOrders}
          to="/admin/orders"
        />
        <Stat
          label={t('admin.dashboard.confirmedOrders')}
          value={byStatus ? (byStatus.CONFIRMED ?? 0) : undefined}
          to="/admin/orders?status=CONFIRMED"
          tone="ok"
        />
        <Stat
          label={t('admin.dashboard.pendingOrders')}
          value={pending}
          to="/admin/orders"
        />
        <Stat
          label={t('admin.dashboard.failedOrders')}
          value={byStatus ? (byStatus.FAILED ?? 0) : undefined}
          to="/admin/orders?status=FAILED"
          tone="bad"
        />
        <Stat
          label={t('admin.dashboard.lowStock')}
          value={lowStock.data?.totalElements}
          to="/admin/inventory?lowStock=true"
          tone="bad"
        />
        <Stat
          label={t('admin.dashboard.totalProducts')}
          value={products.data?.totalElements}
          to="/admin/products"
        />
        <Stat
          label={t('admin.dashboard.registeredUsers')}
          value={usersCount.data}
          to="/admin/users"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">{t('admin.dashboard.topProducts')}</h2>
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            {stats.isLoading ? (
              <div className="flex flex-col gap-2 p-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-8" />
                ))}
              </div>
            ) : !stats.data || stats.data.topProducts.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                {t('admin.dashboard.noSales')}
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('admin.inventory.product')}</TableHead>
                    <TableHead className="text-right">{t('admin.dashboard.unitsSold')}</TableHead>
                    <TableHead className="text-right">{t('admin.dashboard.revenue')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.data.topProducts.map((p) => (
                    <TableRow key={p.productId}>
                      <TableCell>
                        <Link
                          to={`/products/${p.productId}`}
                          className="line-clamp-1 hover:text-primary"
                        >
                          {p.productName}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right font-mono">{p.unitsSold}</TableCell>
                      <TableCell className="text-right font-mono text-deal">
                        {formatCurrency(p.revenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">{t('admin.dashboard.recentOrders')}</h2>
          <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
            {recentOrders.isLoading
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="m-3 h-10" />)
              : recentOrders.data?.content.map((order) => (
                  <Link
                    key={order.orderId}
                    to={`/admin/orders/${order.orderId}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm transition-colors hover:bg-accent/50"
                  >
                    <span className="font-mono text-xs text-muted-foreground">
                      [ {order.orderId.slice(0, 8)}… ]
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(order.createdAt)}
                    </span>
                    <StatusBadge kind="order" value={order.status} />
                    <span className="font-mono font-semibold text-deal">
                      {formatCurrency(order.totalAmount, order.currency)}
                    </span>
                  </Link>
                ))}
          </div>
        </section>
      </div>
    </div>
  )
}
