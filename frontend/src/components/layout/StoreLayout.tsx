import { MenuIcon, PackageIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useSearchParams } from 'react-router-dom'
import { useCategories } from '@/api/products'
import { useSession } from '@/auth/useSession'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { categoryLabel } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { CartButton } from './CartButton'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Logo } from './Logo'
import { NotificationBell } from './NotificationBell'
import { SearchBar } from './SearchBar'
import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'

/** Category links read their "active" state from the catalog URL, not the path. */
function useActiveCategory() {
  const location = useLocation()
  const [params] = useSearchParams()
  if (location.pathname !== '/products') return null
  return params.get('category') ?? (params.get('featured') === 'true' ? '__featured' : '__all')
}

function CategoryBar() {
  const { t } = useTranslation()
  const { data: categories } = useCategories()
  const active = useActiveCategory()
  const item = (key: string, to: string, label: string) => (
    <Link
      key={key}
      to={to}
      aria-current={active === key ? 'page' : undefined}
      className={cn(
        'relative flex h-11 shrink-0 items-center px-3 text-sm whitespace-nowrap transition-colors hover:text-foreground',
        active === key
          ? 'font-semibold text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-foreground'
          : 'text-muted-foreground',
      )}
    >
      {label}
    </Link>
  )
  return (
    <nav aria-label={t('nav.categories')} className="hidden border-t border-border md:block">
      <div className="mx-auto flex max-w-7xl items-center overflow-x-auto px-4 sm:px-6">
        {item('__all', '/products', t('nav.allProducts'))}
        {item('__featured', '/products?featured=true', t('home.featured'))}
        <span className="mx-2 h-4 w-px shrink-0 bg-border" aria-hidden />
        {categories?.map((c) =>
          item(c.value, `/products?category=${encodeURIComponent(c.value)}`, categoryLabel(t, c.value)),
        )}
      </div>
    </nav>
  )
}

function MobileMenu() {
  const { t } = useTranslation()
  const { data: categories } = useCategories()
  const session = useSession()
  const [open, setOpen] = useState(false)
  const link =
    'flex h-11 items-center rounded-md px-3 text-[0.9375rem] hover:bg-muted aria-[current=page]:bg-muted aria-[current=page]:font-semibold'
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className="flex size-10 cursor-pointer items-center justify-center rounded-lg hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring md:hidden"
        aria-label={t('nav.openMenu')}
      >
        <MenuIcon className="size-[22px]" />
      </SheetTrigger>
      <SheetContent side="left" className="w-80 gap-0 overflow-y-auto p-0">
        <SheetHeader className="border-b border-border p-4">
          <SheetTitle asChild>
            <div>
              <Logo />
            </div>
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-0.5 p-3" aria-label={t('nav.categories')} onClick={() => setOpen(false)}>
          <p className="px-3 pt-2 pb-1 text-xs font-semibold text-muted-foreground">{t('nav.shop')}</p>
          <NavLink to="/products" end className={link}>
            {t('nav.allProducts')}
          </NavLink>
          <Link to="/products?featured=true" className={link}>
            {t('home.featured')}
          </Link>
          {categories?.map((c) => (
            <Link key={c.value} to={`/products?category=${encodeURIComponent(c.value)}`} className={link}>
              {categoryLabel(t, c.value)}
            </Link>
          ))}
          <p className="px-3 pt-4 pb-1 text-xs font-semibold text-muted-foreground">{t('nav.yourAccount')}</p>
          {session.isAuthenticated ? (
            <>
              <NavLink to="/orders" className={link}>
                {t('nav.orders')}
              </NavLink>
              <NavLink to="/account/profile" className={link}>
                {t('nav.account')}
              </NavLink>
              <NavLink to="/notifications" className={link}>
                {t('nav.notifications')}
              </NavLink>
              {session.admin && (
                <NavLink to="/admin" className={link}>
                  {t('nav.admin')}
                </NavLink>
              )}
              <button type="button" className={cn(link, 'cursor-pointer text-left')} onClick={() => session.logout()}>
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <>
              <button type="button" className={cn(link, 'cursor-pointer text-left font-semibold')} onClick={() => session.login()}>
                {t('nav.login')}
              </button>
              <button type="button" className={cn(link, 'cursor-pointer text-left')} onClick={() => session.register()}>
                {t('nav.register')}
              </button>
            </>
          )}
        </nav>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border p-4">
          <LanguageSwitcher className="w-fit" />
          <ThemeToggle withLabel />
        </div>
      </SheetContent>
    </Sheet>
  )
}

function Footer() {
  const { t } = useTranslation()
  const { data: categories } = useCategories()
  const heading = 'mb-3 text-sm font-semibold text-foreground'
  const link = 'text-sm text-muted-foreground hover:text-foreground hover:underline'
  return (
    <footer className="mt-16 border-t border-border bg-card">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">{t('footer.about')}</p>
        </div>
        <div>
          <h2 className={heading}>{t('nav.shop')}</h2>
          <ul className="flex flex-col gap-2">
            <li>
              <Link to="/products" className={link}>
                {t('nav.allProducts')}
              </Link>
            </li>
            {categories?.map((c) => (
              <li key={c.value}>
                <Link to={`/products?category=${encodeURIComponent(c.value)}`} className={link}>
                  {categoryLabel(t, c.value)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className={heading}>{t('nav.yourAccount')}</h2>
          <ul className="flex flex-col gap-2">
            <li>
              <Link to="/orders" className={link}>
                {t('nav.orders')}
              </Link>
            </li>
            <li>
              <Link to="/cart" className={link}>
                {t('nav.cart')}
              </Link>
            </li>
            <li>
              <Link to="/account/profile" className={link}>
                {t('nav.account')}
              </Link>
            </li>
            <li>
              <Link to="/account/addresses" className={link}>
                {t('account.addresses')}
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className={heading}>{t('footer.howWeWork')}</h2>
          <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
            <li>{t('footer.point1')}</li>
            <li>{t('footer.point2')}</li>
            <li>{t('footer.point3')}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <span>{t('footer.demo')}</span>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </div>
    </footer>
  )
}

export function StoreLayout() {
  const { t } = useTranslation()
  const session = useSession()
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollRestoration />
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-foreground px-4 py-2 text-sm font-semibold text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t('nav.skipToContent')}
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/90">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:gap-4 sm:px-6">
          <MobileMenu />
          <Logo />
          <SearchBar className="mx-2 hidden max-w-2xl flex-1 md:block lg:mx-6" />
          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <LanguageSwitcher className="hidden lg:flex" />
            <ThemeToggle className="hidden sm:flex" />
            {session.isAuthenticated && (
              <Link
                to="/orders"
                className="hidden h-10 items-center gap-2 rounded-lg px-2.5 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring xl:flex"
              >
                <PackageIcon className="size-5" strokeWidth={1.75} />
                {t('nav.orders')}
              </Link>
            )}
            <NotificationBell />
            <UserMenu />
            <CartButton />
          </div>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <SearchBar id="site-search-mobile" compact />
        </div>
        <CategoryBar />
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>

      <Footer />
    </div>
  )
}
