import { CheckIcon, XIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { Order } from '@/types/order'
import type { OrderFailureReason } from '@/types/enums'

const FORWARD_STEPS = ['CREATED', 'INVENTORY_RESERVED', 'PAYMENT_CHARGED', 'CONFIRMED'] as const

/** Which forward step the saga reached before compensating. */
const failureReached: Record<OrderFailureReason, number> = {
  OUT_OF_STOCK: 0,
  PAYMENT_FAILED: 1,
  DELIVERY_FAILED: 2,
  SAGA_ERROR: 0,
}

export function OrderTimeline({ order }: { order: Order }) {
  const { t } = useTranslation()
  const terminalBad = order.status === 'FAILED' || order.status === 'CANCELLED'
  const reached = terminalBad
    ? order.status === 'CANCELLED'
      ? FORWARD_STEPS.length - 1
      : (failureReached[order.failureReason ?? 'SAGA_ERROR'] ?? 0)
    : FORWARD_STEPS.indexOf(order.status as (typeof FORWARD_STEPS)[number])

  return (
    <ol className="flex flex-col gap-0">
      {FORWARD_STEPS.map((step, i) => {
        const done = i <= reached && !(terminalBad && i > reached)
        const isLast = i === FORWARD_STEPS.length - 1
        const skipForwardTail = terminalBad && i > reached
        if (skipForwardTail && step !== 'CONFIRMED') return null
        if (terminalBad && step === 'CONFIRMED') return null
        return (
          <li key={step} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full border font-mono text-[10px]',
                  done
                    ? 'border-ok/50 bg-ok/15 text-ok'
                    : 'border-border bg-muted text-muted-foreground',
                )}
              >
                {done ? <CheckIcon className="size-3.5" /> : i + 1}
              </span>
              {(!isLast || terminalBad) && (
                <span className={cn('w-px flex-1 min-h-4', done ? 'bg-ok/40' : 'bg-border')} aria-hidden />
              )}
            </div>
            <span className={cn('pb-4 text-sm', done ? '' : 'text-muted-foreground')}>
              {t(`status.order.${step}`)}
            </span>
          </li>
        )
      })}
      {terminalBad && (
        <li className="flex gap-3">
          <span className="flex size-6 items-center justify-center rounded-full border border-destructive/50 bg-destructive/15 text-destructive">
            <XIcon className="size-3.5" />
          </span>
          <span className="text-sm text-destructive">
            {t(`status.order.${order.status}`)}
            {order.failureReason && (
              <span className="ml-2 font-mono text-xs">
                [{t(`status.failure.${order.failureReason}`)}]
              </span>
            )}
          </span>
        </li>
      )}
    </ol>
  )
}
