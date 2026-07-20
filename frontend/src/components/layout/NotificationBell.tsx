import { BellIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useMarkNotificationRead, useNotifications } from '@/api/notifications'
import { useSession } from '@/auth/useSession'
import { Button } from '@/components/ui/button'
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
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={t('nav.notifications')}>
          <BellIcon className="size-5" />
          {unread.length > 0 && (
            <span className="absolute top-1 right-1 size-2 rounded-full bg-deal" aria-hidden />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>{t('nav.notifications')}</span>
          {unread.length > 0 && (
            <span className="font-mono text-xs font-normal text-deal">
              {t('notifications.unread', { count: unread.length })}
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {latest.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            {t('notifications.empty')}
          </p>
        ) : (
          latest.map((n) => (
            <DropdownMenuItem
              key={n.id}
              className="flex cursor-pointer flex-col items-start gap-0.5"
              onSelect={() => {
                if (!n.readAt) markRead.mutate(n.id)
                if (n.orderId) navigate(`/orders/${n.orderId}`)
              }}
            >
              <span className={cn('text-sm', !n.readAt && 'font-semibold')}>
                {t(`notifications.type.${n.type}`)}
              </span>
              <span className="line-clamp-2 text-xs text-muted-foreground">{n.message}</span>
              <span className="font-mono text-[10px] text-muted-foreground/70">
                {formatRelative(n.createdAt)}
              </span>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="cursor-pointer justify-center text-sm">
          <Link to="/notifications">{t('common.viewAll')}</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
