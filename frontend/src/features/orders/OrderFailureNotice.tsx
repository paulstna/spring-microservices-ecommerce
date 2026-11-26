import { CheckIcon, CircleAlertIcon, CreditCardIcon, MapPinOffIcon, PackageXIcon, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { OrderFailureReason } from '@/types/enums'

/**
 * A rolled-back checkout is a normal business outcome, not a crash: say what
 * happened in plain words, reassure about money and cart, and offer the one
 * action that fixes it. The saga's facts back each line:
 * - stock and payment failures happen before any charge;
 * - a delivery failure refunds the payment it already took;
 * - the cart is only emptied after a confirmed order.
 */
const META: Record<OrderFailureReason, { icon: LucideIcon; to: string; money: 'notCharged' | 'refunded' | 'maybeRefunded' }> = {
  PAYMENT_FAILED: { icon: CreditCardIcon, to: '/checkout', money: 'notCharged' },
  OUT_OF_STOCK: { icon: PackageXIcon, to: '/cart', money: 'notCharged' },
  DELIVERY_FAILED: { icon: MapPinOffIcon, to: '/checkout', money: 'refunded' },
  SAGA_ERROR: { icon: CircleAlertIcon, to: '/checkout', money: 'maybeRefunded' },
}

interface OrderFailureNoticeProps {
  reason: OrderFailureReason | null
  orderId: string
  /** "page" is the checkout result hero; "inline" sits inside the order detail */
  variant?: 'page' | 'inline'
  /** the order detail is already the detail: don't link to itself */
  showDetailLink?: boolean
}

export function OrderFailureNotice({ reason, orderId, variant = 'page', showDetailLink = true }: OrderFailureNoticeProps) {
  const { t } = useTranslation()
  const key = reason ?? 'SAGA_ERROR'
  const { icon: Icon, to, money } = META[key]
  const page = variant === 'page'
  const Heading = page ? 'h1' : 'h2'

  return (
    <div className={cn('flex flex-col gap-5 sm:flex-row sm:gap-6', page && 'sm:items-start')}>
      <span
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full bg-warn/12 text-warn',
          page ? 'size-14' : 'size-11',
        )}
      >
        <Icon className={page ? 'size-7' : 'size-5'} strokeWidth={1.75} aria-hidden />
      </span>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Heading className={cn('font-bold', page ? 'text-2xl sm:text-[1.75rem]' : 'text-lg')}>
            {t(`failure.${key}.title`)}
          </Heading>
          <p className="max-w-[60ch] text-muted-foreground">{t(`failure.${key}.body`)}</p>
        </div>
        <ul className="flex flex-col gap-1.5 text-sm">
          <li className="flex items-center gap-2">
            <CheckIcon className="size-4 shrink-0 text-ok" strokeWidth={2.5} aria-hidden />
            {t(`failure.${money}`)}
          </li>
          <li className="flex items-center gap-2">
            <CheckIcon className="size-4 shrink-0 text-ok" strokeWidth={2.5} aria-hidden />
            {t('failure.cartKept')}
          </li>
        </ul>
        <div className="flex flex-wrap gap-3 pt-1">
          <Button asChild size={page ? 'lg' : 'default'}>
            <Link to={to}>{t(`failure.${key}.cta`)}</Link>
          </Button>
          {showDetailLink && (
            <Button asChild size={page ? 'lg' : 'default'} variant="outline">
              <Link to={`/orders/${orderId}`}>{t('failure.viewDetail')}</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
