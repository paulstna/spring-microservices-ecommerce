import { BellOffIcon, CheckIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useMarkNotificationRead, useNotifications } from '@/api/notifications'
import { EmptyState } from '@/components/shared/EmptyState'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { NotificationType } from '@/types/enums'

const typeTone: Record<NotificationType, string> = {
  ORDER_CONFIRMED: 'bg-ok',
  ORDER_FAILED: 'bg-destructive',
  SHIPMENT_SHIPPED: 'bg-info',
  SHIPMENT_DELIVERED: 'bg-ok',
}

export function NotificationsPage() {
  const { t } = useTranslation()
  const { data: notifications, isLoading } = useNotifications()
  const markRead = useMarkNotificationRead()

  if (isLoading) return <FullPageSpinner />

  if (!notifications || notifications.length === 0) {
    return (
      <EmptyState
        icon={BellOffIcon}
        title={t('notifications.empty')}
        body={t('notifications.emptyBody')}
      />
    )
  }

  const sorted = [...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unreadCount = sorted.filter((n) => !n.readAt).length

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-xl font-semibold">{t('notifications.title')}</h1>
        {unreadCount > 0 && (
          <span className="font-mono text-xs text-deal">
            {t('notifications.unread', { count: unreadCount })}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-2">
        {sorted.map((n) => (
          <div
            key={n.id}
            className={cn(
              'flex items-start gap-3 rounded-lg border p-4',
              n.readAt ? 'border-border bg-card/50' : 'border-primary/30 bg-card',
            )}
          >
            <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.readAt ? 'bg-muted' : typeTone[n.type])} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className={cn('text-sm', !n.readAt && 'font-semibold')}>
                {t(`notifications.type.${n.type}`)}
              </p>
              <p className="text-sm text-muted-foreground">{n.message}</p>
              <div className="mt-1 flex items-center gap-3">
                <span className="font-mono text-[11px] text-muted-foreground/70">
                  {formatDateTime(n.createdAt)}
                </span>
                {n.orderId && (
                  <Link
                    to={`/orders/${n.orderId}`}
                    className="font-mono text-[11px] text-info hover:underline"
                  >
                    [ {t('checkout.viewOrder')} ]
                  </Link>
                )}
              </div>
            </div>
            {!n.readAt && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={() => markRead.mutate(n.id)}
              >
                <CheckIcon className="size-3" />
                {t('notifications.markRead')}
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
