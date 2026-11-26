import { BellOffIcon, CheckCheckIcon, CircleAlertIcon, CircleCheckIcon, PackageCheckIcon, TruckIcon, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useMarkNotificationRead, useNotifications } from '@/api/notifications'
import { Breadcrumbs } from '@/components/shared/Breadcrumbs'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { formatDateTime, formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { NotificationType } from '@/types/enums'

const typeIcon: Record<NotificationType, { icon: LucideIcon; tone: string }> = {
  ORDER_CONFIRMED: { icon: CircleCheckIcon, tone: 'bg-ok/10 text-ok' },
  ORDER_FAILED: { icon: CircleAlertIcon, tone: 'bg-destructive/10 text-destructive' },
  SHIPMENT_SHIPPED: { icon: TruckIcon, tone: 'bg-info/10 text-info' },
  SHIPMENT_DELIVERED: { icon: PackageCheckIcon, tone: 'bg-ok/10 text-ok' },
}

export function NotificationsPage() {
  const { t } = useTranslation()
  const { data: notifications, isLoading } = useNotifications()
  const markRead = useMarkNotificationRead()

  const sorted = [...(notifications ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unread = sorted.filter((n) => !n.readAt)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Breadcrumbs items={[{ label: t('nav.account'), to: '/account/profile' }, { label: t('notifications.title') }]} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">{t('notifications.title')}</h1>
          {notifications && (
            <p className="text-sm text-muted-foreground">
              {unread.length > 0 ? t('notifications.unread', { count: unread.length }) : t('notifications.allRead')}
            </p>
          )}
        </div>
        {unread.length > 0 && (
          <Button
            variant="outline"
            disabled={markRead.isPending}
            onClick={() => unread.forEach((n) => markRead.mutate(n.id))}
          >
            <CheckCheckIcon />
            {t('notifications.markAllRead')}
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3" aria-busy>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={BellOffIcon}
          title={t('notifications.empty')}
          body={t('notifications.emptyBody')}
          action={
            <Button asChild variant="outline">
              <Link to="/orders">{t('nav.orders')}</Link>
            </Button>
          }
        />
      ) : (
        <ul className="overflow-hidden rounded-xl border border-border bg-card">
          {sorted.map((n) => {
            const { icon: Icon, tone } = typeIcon[n.type] ?? typeIcon.ORDER_CONFIRMED
            return (
              <li
                key={n.id}
                className={cn('flex items-start gap-4 border-b border-border p-4 last:border-b-0 sm:p-5', !n.readAt && 'bg-info/[0.04]')}
              >
                <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', tone)}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={cn('text-[0.9375rem]', n.readAt ? 'font-medium' : 'font-semibold')}>
                      {t(`notifications.type.${n.type}`)}
                    </p>
                    {!n.readAt && (
                      <span className="rounded-md bg-info px-1.5 py-0.5 text-[10px] font-bold text-on-state uppercase">
                        {t('notifications.new')}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{n.message}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <time dateTime={n.createdAt} title={formatDateTime(n.createdAt)} className="text-xs text-muted-foreground">
                      {formatRelative(n.createdAt)}
                    </time>
                    {n.orderId && (
                      <Link
                        to={`/orders/${n.orderId}`}
                        onClick={() => !n.readAt && markRead.mutate(n.id)}
                        className="font-semibold underline-offset-4 hover:underline"
                      >
                        {t('checkout.viewOrder')}
                      </Link>
                    )}
                    {!n.readAt && (
                      <button
                        type="button"
                        onClick={() => markRead.mutate(n.id)}
                        className="cursor-pointer text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                      >
                        {t('notifications.markRead')}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
