import { MinusIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

interface QuantityStepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
  className?: string
  size?: 'sm' | 'md'
  /** When min is 0, the minus button becomes a remove button at quantity 1 */
  removeAtMin?: boolean
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max,
  disabled,
  className,
  size = 'md',
  removeAtMin,
}: QuantityStepperProps) {
  const { t } = useTranslation()
  const atMax = max !== undefined && value >= max
  const showRemove = removeAtMin && value <= 1
  const btn = cn(
    'flex cursor-pointer items-center justify-center text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:text-muted-foreground/50 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    size === 'sm' ? 'size-8' : 'size-10',
  )
  return (
    <div
      className={cn('inline-flex items-center overflow-hidden rounded-lg border border-input bg-card', className)}
      role="group"
      aria-label={t('product.quantity')}
    >
      <button
        type="button"
        className={btn}
        disabled={disabled || (!showRemove && value <= min)}
        onClick={() => onChange(value - 1)}
        aria-label={showRemove ? t('cart.remove') : t('product.decrease')}
      >
        {showRemove ? <Trash2Icon className="size-4" /> : <MinusIcon className="size-4" />}
      </button>
      <output
        className={cn('min-w-9 text-center text-sm font-semibold tabular', size === 'sm' && 'min-w-7')}
        aria-live="polite"
      >
        {value}
      </output>
      <button
        type="button"
        className={btn}
        disabled={disabled || atMax}
        onClick={() => onChange(value + 1)}
        aria-label={t('product.increase')}
      >
        <PlusIcon className="size-4" />
      </button>
    </div>
  )
}
