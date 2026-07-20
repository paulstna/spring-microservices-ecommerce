import { SearchIcon, ZapIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, ScrollRestoration, useNavigate, useSearchParams } from 'react-router-dom'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { Input } from '@/components/ui/input'
import { CartButton } from './CartButton'
import { LanguageSwitcher } from './LanguageSwitcher'
import { NotificationBell } from './NotificationBell'
import { UserMenu } from './UserMenu'

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="VOLTAJE">
      <span className="chamfer-sm flex size-8 items-center justify-center bg-primary">
        <ZapIcon className="size-5 text-primary-foreground" />
      </span>
      <span className="font-display text-lg font-bold tracking-widest">VOLTAJE</span>
    </Link>
  )
}

function SearchBar({ className }: { className?: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [term, setTerm] = useState(searchParams.get('q') ?? '')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = term.trim()
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products')
  }

  return (
    <form onSubmit={submit} className={className} role="search">
      <div className="relative">
        <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={t('nav.searchPlaceholder')}
          className="bg-card pl-9"
          aria-label={t('common.search')}
        />
      </div>
    </form>
  )
}

export function StoreLayout() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollRestoration />
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            <Link
              to="/products"
              className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {t('nav.catalog')}
            </Link>
          </nav>
          <SearchBar className="hidden flex-1 md:block md:max-w-md" />
          <div className="ml-auto flex items-center gap-1">
            <LanguageSwitcher />
            <NotificationBell />
            <CartButton />
            <UserMenu />
          </div>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <SearchBar />
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row">
          <span className="font-display tracking-widest">VOLTAJE</span>
          <span>{t('common.tagline')}</span>
          <span className="font-mono">demo · spring-microservices-ecommerce</span>
        </div>
      </footer>
    </div>
  )
}
