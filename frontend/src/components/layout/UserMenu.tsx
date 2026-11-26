import {
  BellIcon,
  ChevronDownIcon,
  LogOutIcon,
  MapPinIcon,
  PackageIcon,
  ShieldIcon,
  UserIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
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
import { cn } from '@/lib/utils'

export function UserMenu({ compact, inverted }: { compact?: boolean; inverted?: boolean }) {
  const { t } = useTranslation()
  const session = useSession()

  if (!session.isAuthenticated) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-expanded:bg-muted"
          aria-label={t('nav.login')}
        >
          <UserIcon className="size-[22px]" strokeWidth={1.75} />
          <span className={cn('hidden flex-col leading-tight', !compact && 'lg:flex')}>
            <span className="text-xs text-muted-foreground">{t('nav.hello')}</span>
            <span className="text-sm font-semibold">{t('nav.login')}</span>
          </span>
          <ChevronDownIcon className="hidden size-4 opacity-60 lg:block" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64 p-3">
          <Button className="w-full" onClick={() => session.login()}>
            {t('nav.login')}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            {t('nav.newCustomer')}{' '}
            <button
              type="button"
              onClick={() => session.register()}
              className="cursor-pointer font-semibold text-foreground underline hover:no-underline"
            >
              {t('nav.register')}
            </button>
          </p>
          <DropdownMenuSeparator className="my-3" />
          <DropdownMenuItem asChild className="cursor-pointer">
            <Link to="/orders">
              <PackageIcon />
              {t('nav.orders')}
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  const initial = session.displayName.charAt(0).toUpperCase() || '?'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'flex h-10 cursor-pointer items-center gap-2 rounded-lg px-2 transition-colors focus-visible:outline-2 focus-visible:outline-ring',
          inverted ? 'text-white hover:bg-white/10 aria-expanded:bg-white/10' : 'hover:bg-muted aria-expanded:bg-muted',
        )}
        aria-label={t('nav.accountMenu', { name: session.displayName })}
      >
        <span
          className={cn(
            'flex size-7 items-center justify-center rounded-full text-xs font-bold',
            inverted ? 'bg-white text-sidebar' : 'bg-foreground text-background',
          )}
          aria-hidden
        >
          {initial}
        </span>
        <span className={cn('hidden flex-col text-left leading-tight', !compact && 'lg:flex')}>
          <span className={cn('text-xs', inverted ? 'text-white/70' : 'text-muted-foreground')}>
            {t('nav.helloName', { name: session.displayName })}
          </span>
          <span className="text-sm font-semibold">{t('nav.accountAndOrders')}</span>
        </span>
        <ChevronDownIcon className="hidden size-4 opacity-60 lg:block" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-2">
          <span className="text-xs font-normal text-muted-foreground">{t('nav.signedInAs')}</span>
          <span className="truncate text-sm font-semibold text-foreground">{session.displayName}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="cursor-pointer">
          <Link to="/orders">
            <PackageIcon />
            {t('nav.orders')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="cursor-pointer">
          <Link to="/account/profile">
            <UserIcon />
            {t('nav.account')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="cursor-pointer">
          <Link to="/account/addresses">
            <MapPinIcon />
            {t('account.addresses')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="cursor-pointer">
          <Link to="/notifications">
            <BellIcon />
            {t('nav.notifications')}
          </Link>
        </DropdownMenuItem>
        {session.admin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link to="/admin">
                <ShieldIcon />
                {t('nav.admin')}
              </Link>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="cursor-pointer" onSelect={() => session.logout()}>
          <LogOutIcon />
          {t('nav.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
