import { MinusIcon, PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface QuantityStepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
  className?: string
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max,
  disabled,
  className,
}: QuantityStepperProps) {
  return (
    <div className={cn('inline-flex items-center gap-1 rounded-md border border-border', className)}>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
        aria-label="-1"
      >
        <MinusIcon className="size-3.5" />
      </Button>
      <span className="min-w-8 text-center font-mono text-sm tabular-nums">{value}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={disabled || (max !== undefined && value >= max)}
        onClick={() => onChange(value + 1)}
        aria-label="+1"
      >
        <PlusIcon className="size-3.5" />
      </Button>
    </div>
  )
}
