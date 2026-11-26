import { CheckIcon, XIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

export type ChargeStepState = 'done' | 'current' | 'todo' | 'failed'

export interface ChargeStep {
  key: string
  label: string
  state: ChargeStepState
  /** Optional second line under the label (a date, a reason) */
  detail?: string
}

interface ChargeLineProps {
  steps: ChargeStep[]
  /** Accessible name for the whole progress list */
  label: string
  className?: string
  /** Horizontal on every width (short lists such as the checkout steps) */
  alwaysHorizontal?: boolean
}

/**
 * VOLTAJE's signature: progress as a line that charges, in brand yellow, from
 * the first step to the last one reached. The checkout steps and an order's
 * saga share it, so "where am I / where is my order" always looks the same.
 * Done steps carry a check, a failed one an X: colour is never the only cue.
 */
export function ChargeLine({ steps, label, className, alwaysHorizontal }: ChargeLineProps) {
  const lastReached = steps.reduce(
    (acc, s, i) => (s.state === 'done' || s.state === 'current' || s.state === 'failed' ? i : acc),
    0,
  )
  // a failed run charges only up to its last completed step; the broken step stands alone
  const lastDone = steps.reduce((acc, s, i) => (s.state === 'done' ? i : acc), 0)
  const failed = steps.some((s) => s.state === 'failed')
  const fillTo = failed ? lastDone : lastReached
  const target = steps.length > 1 ? fillTo / (steps.length - 1) : 1
  // charge from zero on mount so the fill reads as movement, not decoration
  const [fill, setFill] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setFill(target))
    return () => cancelAnimationFrame(id)
  }, [target])

  const inset = `calc(100% / ${steps.length * 2})`

  return (
    <ol
      aria-label={label}
      className={cn(
        'relative grid gap-0',
        alwaysHorizontal ? 'grid-flow-col auto-cols-fr' : 'md:grid-flow-col md:auto-cols-fr',
        className,
      )}
    >
      {/* horizontal track */}
      <span
        aria-hidden
        className={cn('absolute top-3.5 h-1 rounded-full bg-border', !alwaysHorizontal && 'hidden md:block')}
        style={{ left: inset, right: inset }}
      >
        <span
          className="charge-fill absolute inset-0 rounded-full bg-brand"
          style={{ transform: `scaleX(${fill})` }}
        />
      </span>
      {steps.map((step, i) => {
        const isLast = i === steps.length - 1
        return (
          <li
            key={step.key}
            aria-current={step.state === 'current' ? 'step' : undefined}
            className={cn(
              'relative flex gap-3',
              alwaysHorizontal
                ? 'flex-col items-center text-center'
                : 'pb-5 last:pb-0 md:flex-col md:items-center md:pb-0 md:text-center',
            )}
          >
            {/* vertical track segment (mobile) */}
            {!alwaysHorizontal && !isLast && (
              <span
                aria-hidden
                className={cn(
                  'absolute top-8 bottom-1 left-4 w-1 -translate-x-1/2 rounded-full md:hidden',
                  i < fillTo ? 'bg-brand' : 'bg-border',
                )}
              />
            )}
            <span
              className={cn(
                'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold tabular',
                step.state === 'done' && 'border-foreground bg-foreground text-background',
                step.state === 'current' && 'border-foreground bg-brand text-brand-foreground',
                step.state === 'failed' && 'border-destructive bg-destructive text-on-state',
                step.state === 'todo' && 'border-border bg-card text-muted-foreground',
              )}
            >
              {step.state === 'done' ? (
                <CheckIcon className="size-4" strokeWidth={3} />
              ) : step.state === 'failed' ? (
                <XIcon className="size-4" strokeWidth={3} />
              ) : (
                i + 1
              )}
            </span>
            <span className={cn('flex min-w-0 flex-col pt-1', alwaysHorizontal ? 'px-1' : 'md:px-2 md:pt-0')}>
              <span
                className={cn(
                  'text-sm leading-snug',
                  step.state === 'todo' ? 'text-muted-foreground' : 'font-medium text-foreground',
                  step.state === 'failed' && 'text-destructive',
                )}
              >
                {step.label}
              </span>
              {step.detail && (
                <span className={cn('text-xs text-muted-foreground', step.state === 'failed' && 'text-destructive/90')}>
                  {step.detail}
                </span>
              )}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
