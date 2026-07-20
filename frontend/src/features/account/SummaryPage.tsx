import { useTranslation } from 'react-i18next'
import { useOrderSummary } from '@/api/orders'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { formatCurrency, formatDateTime } from '@/lib/format'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="chamfer-sm flex flex-col gap-1 border border-border bg-card p-4">
      <span className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">
        {label}
      </span>
      <span className="font-mono text-2xl font-bold">{value}</span>
    </div>
  )
}

export function SummaryPage() {
  const { t } = useTranslation()
  const { data: summary, isLoading } = useOrderSummary()

  if (isLoading || !summary) return <FullPageSpinner />

  if (summary.totalOrders === 0) {
    return <p className="text-sm text-muted-foreground">{t('account.summaryNoOrders')}</p>
  }

  const byStatus = Object.entries(summary.ordersByStatus).filter(([, count]) => (count ?? 0) > 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={t('account.summaryTotalOrders')} value={String(summary.totalOrders)} />
        <Stat label={t('account.summaryTotalSpent')} value={formatCurrency(summary.totalSpent)} />
        <Stat
          label={t('account.summaryLastOrder')}
          value={summary.lastOrderAt ? formatDateTime(summary.lastOrderAt) : '—'}
        />
      </div>
      {byStatus.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold">{t('account.summaryByStatus')}</h2>
          <div className="flex flex-col gap-2">
            {byStatus.map(([status, count]) => (
              <div key={status} className="flex items-center justify-between">
                <StatusBadge kind="order" value={status} />
                <span className="font-mono text-sm">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
