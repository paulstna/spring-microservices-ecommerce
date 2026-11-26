import { ZapIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

/** The bolt tile is the one place the brand yellow is always visible. */
export function BoltMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand', className)}
    >
      <ZapIcon className="size-[18px] fill-brand-foreground text-brand-foreground" strokeWidth={1.5} />
    </span>
  )
}

export function Logo({ to = '/', suffix, inverted }: { to?: string; suffix?: string; inverted?: boolean }) {
  return (
    <Link
      to={to}
      className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      aria-label={suffix ? `VOLTAJE ${suffix}` : 'VOLTAJE'}
    >
      <BoltMark />
      <span className={cn('text-[1.0625rem] font-extrabold tracking-[0.06em]', inverted && 'text-white')}>
        VOLTAJE
      </span>
      {suffix && (
        <span
          className={cn(
            'rounded-md px-1.5 py-0.5 text-xs font-medium',
            inverted ? 'bg-white/10 text-white/80' : 'bg-muted text-muted-foreground',
          )}
        >
          {suffix}
        </span>
      )}
    </Link>
  )
}
