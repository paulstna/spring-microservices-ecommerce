import { StarIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

interface RatingStarsProps {
  rating: number
  /** When set, stars become clickable (review form) */
  onChange?: (rating: number) => void
  className?: string
  size?: number
}

export function RatingStars({ rating, onChange, className, size = 16 }: RatingStarsProps) {
  const { t } = useTranslation()
  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      role={onChange ? 'radiogroup' : 'img'}
      aria-label={onChange ? t('reviews.rating') : t('reviews.ratingOf', { rating: rating.toFixed(1) })}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = rating >= star - 0.25
        const icon = (
          <StarIcon
            size={size}
            aria-hidden
            className={cn(
              filled ? 'fill-star text-star' : 'fill-muted text-border',
              onChange && 'transition-transform group-hover/star:scale-110',
            )}
          />
        )
        if (!onChange) return <span key={star}>{icon}</span>
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={rating === star}
            aria-label={t('reviews.stars', { count: star })}
            onClick={() => onChange(star)}
            className="group/star cursor-pointer rounded-sm p-0.5 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {icon}
          </button>
        )
      })}
    </span>
  )
}
