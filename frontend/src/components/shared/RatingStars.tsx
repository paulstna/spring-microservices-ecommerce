import { StarIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RatingStarsProps {
  rating: number
  /** When set, stars become clickable (review form) */
  onChange?: (rating: number) => void
  className?: string
  size?: number
}

export function RatingStars({ rating, onChange, className, size = 16 }: RatingStarsProps) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} role={onChange ? 'radiogroup' : undefined}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = rating >= star - 0.25
        const star_ = (
          <StarIcon
            size={size}
            className={cn(
              filled ? 'fill-deal text-deal' : 'text-muted-foreground/40',
              onChange && 'transition-transform hover:scale-110',
            )}
          />
        )
        if (!onChange) return <span key={star}>{star_}</span>
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={rating === star}
            aria-label={String(star)}
            onClick={() => onChange(star)}
            className="cursor-pointer rounded-sm p-0.5 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {star_}
          </button>
        )
      })}
    </span>
  )
}
