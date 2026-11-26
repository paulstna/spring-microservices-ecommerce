import {
  BoxesIcon,
  ExternalLinkIcon,
  LayoutDashboardIcon,
  MenuIcon,
  PackageIcon,
  ShoppingBagIcon,
  UsersIcon,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { BoltMark } from '@/components/layout/Logo'
import { UserMenu } from '@/components/layout/UserMenu'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

const NAV = [
  { to: '/admin', end: true, labelKey: 'admin.navDashboard', icon: LayoutDashboardIcon },
  { to: '/admin/orders', end: false, labelKey: 'admin.navOrders', icon: ShoppingBagIcon },
  { to: '/admin/products', end: false, labelKey: 'admin.navProducts', icon: PackageIcon },
  { to: '/admin/inventory', end: false, labelKey: 'admin.navInventory', icon: BoxesIcon },
  { to: '/admin/users', end: false, labelKey: 'admin.navUsers', icon: UsersIcon },
]

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <Link
        to="/admin"
        onClick={onNavigate}
        className="flex h-16 items-center gap-2.5 px-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring"
        aria-label={`VOLTAJE · ${t('admin.title')}`}
      >
        <BoltMark />
        <span className="flex flex-col leading-tight">
          <span className="text-sm font-extrabold tracking-[0.06em] text-white">VOLTAJE</span>
          <span className="text-xs text-sidebar-foreground/60">{t('admin.backOffice')}</span>
        </span>
      </Link>
      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4" aria-label={t('admin.title')}>
        {NAV.map(({ to, end, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-sidebar-ring',
                isActive
                  ? 'bg-sidebar-accent font-semibold text-white'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-white',
              )
            }
          >
            <Icon className="size-[18px] shrink-0" aria-hidden />
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>
      <div className="flex flex-col gap-3 border-t border-sidebar-border p-3">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-white"
        >
          <ExternalLinkIcon className="size-[18px] shrink-0" aria-hidden />
          {t('admin.backToStore')}
        </Link>
        <LanguageSwitcher inverted className="w-fit" />
      </div>
    </div>
  )
}

export function AdminLayout() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const current = NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))

  return (
    <div className="flex min-h-screen">
      <ScrollRestoration />
      <a
        href="#admin-main"
        className="sr-only z-50 rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t('nav.skipToContent')}
      </a>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 lg:block">
        <SidebarContent />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              className="flex size-10 cursor-pointer items-center justify-center rounded-lg hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring lg:hidden"
              aria-label={t('nav.openMenu')}
            >
              <MenuIcon className="size-[22px]" />
            </SheetTrigger>
            <SheetContent side="left" className="w-64 border-0 p-0">
              <SheetTitle className="sr-only">{t('admin.title')}</SheetTitle>
              <SidebarContent onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="text-sm text-muted-foreground">
            {t('admin.backOffice')}
            {current && (
              <>
                {' / '}
                <span className="font-medium text-foreground">{t(current.labelKey)}</span>
              </>
            )}
          </span>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>
        <main id="admin-main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[90rem]">
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  )
}
