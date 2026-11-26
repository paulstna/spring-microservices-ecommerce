import { BellIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useMarkNotificationRead, useNotifications } from '@/api/notifications'
import { useSession } from '@/auth/useSession'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'

export function NotificationBell() {
  const { t } = useTranslation()
  const { isAuthenticated } = useSession()
  const navigate = useNavigate()
  const { data: notifications } = useNotifications(isAuthenticated)
  const markRead = useMarkNotificationRead()

  if (!isAuthenticated) return null
  const unread = notifications?.filter((n) => !n.readAt) ?? []
  const latest = [...(notifications ?? [])]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="relative flex size-10 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-expanded:bg-muted"
        aria-label={
          unread.length > 0
            ? `${t('nav.notifications')} · ${t('notifications.unread', { count: unread.length })}`
            : t('nav.notifications')
        }
      >
        <BellIcon className="size-[22px]" strokeWidth={1.75} />
        {unread.length > 0 && (
          <span
            className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-on-state tabular ring-2 ring-card"
            aria-hidden
          >
            {unread.length > 9 ? '9+' : unread.length}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem] p-0">
        <DropdownMenuLabel className="flex items-center justify-between px-4 py-3 text-sm font-semibold text-foreground">
          <span>{t('nav.notifications')}</span>
          {unread.length > 0 && (
            <span className="text-xs font-medium text-muted-foreground">
              {t('notifications.unread', { count: unread.length })}
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="m-0" />
        {latest.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t('notifications.empty')}</p>
        ) : (
          <div className="max-h-96 overflow-y-auto p-1">
            {latest.map((n) => (
              <DropdownMenuItem
                key={n.id}
                className="flex cursor-pointer items-start gap-3 rounded-md px-3 py-2.5"
                onSelect={() => {
                  if (!n.readAt) markRead.mutate(n.id)
                  navigate(n.orderId ? `/orders/${n.orderId}` : '/notifications')
                }}
              >
                <span
                  className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.readAt ? 'bg-transparent' : 'bg-info')}
                  aria-hidden
                />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className={cn('text-sm', !n.readAt ? 'font-semibold' : 'font-medium')}>
                    {t(`notifications.type.${n.type}`)}
                    {!n.readAt && <span className="sr-only"> · {t('notifications.unreadLabel')}</span>}
                  </span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">{n.message}</span>
                  <span className="text-xs text-muted-foreground">{formatRelative(n.createdAt)}</span>
                </span>
              </DropdownMenuItem>
            ))}
          </div>
        )}
        <DropdownMenuSeparator className="m-0" />
        <DropdownMenuItem asChild className="cursor-pointer justify-center rounded-none py-3 text-sm font-medium">
          <Link to="/notifications">{t('notifications.viewAll')}</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
