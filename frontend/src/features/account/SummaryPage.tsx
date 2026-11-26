import { BarChart3Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useOrderSummary } from '@/api/orders'
import { EmptyState } from '@/components/shared/EmptyState'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatDateTime } from '@/lib/format'

export function SummaryPage() {
  const { t } = useTranslation()
  const { data: summary, isLoading } = useOrderSummary()

  if (isLoading || !summary) return <FullPageSpinner />

  if (summary.totalOrders === 0) {
    return (
      <EmptyState
        icon={BarChart3Icon}
        title={t('account.summaryNoOrders')}
        body={t('orders.emptyBody')}
        action={
          <Button asChild>
            <Link to="/products">{t('cart.emptyCta')}</Link>
          </Button>
        }
      />
    )
  }

  const byStatus = Object.entries(summary.ordersByStatus).filter(([, count]) => (count ?? 0) > 0)
  const max = Math.max(...byStatus.map(([, c]) => c ?? 0), 1)

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid divide-y divide-border rounded-xl border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="flex flex-col gap-1 p-5">
          <dt className="text-sm text-muted-foreground">{t('account.summaryTotalSpent')}</dt>
          <dd className="text-2xl font-bold tracking-tight tabular">{formatCurrency(summary.totalSpent)}</dd>
        </div>
        <div className="flex flex-col gap-1 p-5">
          <dt className="text-sm text-muted-foreground">{t('account.summaryTotalOrders')}</dt>
          <dd className="text-2xl font-bold tracking-tight tabular">{summary.totalOrders}</dd>
        </div>
        <div className="flex flex-col gap-1 p-5">
          <dt className="text-sm text-muted-foreground">{t('account.summaryLastOrder')}</dt>
          <dd className="text-base font-semibold">{summary.lastOrderAt ? formatDateTime(summary.lastOrderAt) : '—'}</dd>
        </div>
      </dl>
      {byStatus.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-5" aria-labelledby="by-status">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="by-status" className="text-base font-semibold">
              {t('account.summaryByStatus')}
            </h2>
            <Link to="/orders" className="text-sm font-semibold underline-offset-4 hover:underline">
              {t('nav.orders')}
            </Link>
          </div>
          <ul className="flex flex-col gap-3">
            {byStatus.map(([status, count]) => (
              <li key={status} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3">
                <StatusBadge kind="order" value={status} />
                <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${((count ?? 0) / max) * 100}%` }} />
                </span>
                <span className="text-right text-sm font-semibold tabular">{count}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
