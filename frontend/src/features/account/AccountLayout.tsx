import { BarChart3Icon, BellIcon, MapPinIcon, PackageIcon, UserIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useSession } from '@/auth/useSession'
import { Breadcrumbs } from '@/components/shared/Breadcrumbs'
import { cn } from '@/lib/utils'

const TABS = [
  { to: '/account/profile', labelKey: 'account.tabProfile', icon: UserIcon },
  { to: '/account/addresses', labelKey: 'account.tabAddresses', icon: MapPinIcon },
  { to: '/account/summary', labelKey: 'account.tabSummary', icon: BarChart3Icon },
]

export function AccountLayout() {
  const { t } = useTranslation()
  const { displayName } = useSession()
  const location = useLocation()
  const current = TABS.find((tab) => location.pathname.startsWith(tab.to))
  const item =
    'flex h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-sm whitespace-nowrap transition-colors hover:bg-muted'

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: t('nav.account'), to: '/account/profile' },
          ...(current ? [{ label: t(current.labelKey) }] : []),
        ]}
      />
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">{t('account.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('nav.helloName', { name: displayName })}</p>
      </div>
      <div className="grid gap-6 md:grid-cols-[220px_1fr] md:gap-10">
        <nav aria-label={t('account.title')} className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <ul className="flex gap-1 md:flex-col">
            {TABS.map(({ to, labelKey, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    cn(item, isActive ? 'bg-card font-semibold text-foreground ring-1 ring-border' : 'text-muted-foreground')
                  }
                >
                  <Icon className="size-4" aria-hidden />
                  {t(labelKey)}
                </NavLink>
              </li>
            ))}
            <li className="hidden md:my-2 md:block md:h-px md:bg-border" aria-hidden />
            <li>
              <Link to="/orders" className={cn(item, 'text-muted-foreground')}>
                <PackageIcon className="size-4" aria-hidden />
                {t('nav.orders')}
              </Link>
            </li>
            <li>
              <Link to="/notifications" className={cn(item, 'text-muted-foreground')}>
                <BellIcon className="size-4" aria-hidden />
                {t('nav.notifications')}
              </Link>
            </li>
          </ul>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
