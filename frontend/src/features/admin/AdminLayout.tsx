import {
  ArrowLeftIcon,
  BoxesIcon,
  LayoutDashboardIcon,
  PackageIcon,
  ShoppingBagIcon,
  UsersIcon,
  ZapIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher'
import { UserMenu } from '@/components/layout/UserMenu'
import { cn } from '@/lib/utils'

const NAV = [
  { to: '/admin', end: true, labelKey: 'admin.navDashboard', icon: LayoutDashboardIcon },
  { to: '/admin/products', end: false, labelKey: 'admin.navProducts', icon: PackageIcon },
  { to: '/admin/inventory', end: false, labelKey: 'admin.navInventory', icon: BoxesIcon },
  { to: '/admin/orders', end: false, labelKey: 'admin.navOrders', icon: ShoppingBagIcon },
  { to: '/admin/users', end: false, labelKey: 'admin.navUsers', icon: UsersIcon },
]

export function AdminLayout() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-screen">
      <ScrollRestoration />
      <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col border-r border-border bg-sidebar md:w-56">
        <Link to="/admin" className="flex items-center gap-2 px-4 py-4" aria-label="VOLTAJE admin">
          <span className="chamfer-sm flex size-8 shrink-0 items-center justify-center bg-primary">
            <ZapIcon className="size-5 text-primary-foreground" />
          </span>
          <span className="hidden font-display text-sm font-bold tracking-widest md:inline">
            VOLTAJE
            <span className="ml-1 font-mono text-[10px] font-normal text-info">/admin</span>
          </span>
        </Link>
        <nav className="flex flex-1 flex-col gap-1 px-2 py-2" aria-label={t('admin.title')}>
          {NAV.map(({ to, end, labelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-primary/15 font-medium text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )
              }
            >
              <Icon className="size-4 shrink-0" />
              <span className="hidden md:inline">{t(labelKey)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="px-2 py-3">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ArrowLeftIcon className="size-4 shrink-0" />
            <span className="hidden md:inline">{t('admin.backToStore')}</span>
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-2 border-b border-border px-6 py-3">
          <LanguageSwitcher />
          <UserMenu />
        </header>
        <main className="flex-1 p-6">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}
