import { BadgeCheckIcon, MessageSquareIcon, PencilIcon, ShieldXIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePurchaseVerified } from '@/api/orders'
import { useRatingSummary, useReviews, useDeleteReview } from '@/api/reviews'
import { useSession } from '@/auth/useSession'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PaginationControls } from '@/components/shared/PaginationControls'
import { RatingStars } from '@/components/shared/RatingStars'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Review } from '@/types/review'
import { ReviewFormDialog } from './ReviewFormDialog'

function SummaryPanel({
  productId,
  ratingFilter,
  onFilter,
}: {
  productId: string
  ratingFilter: number | undefined
  onFilter: (rating: number | undefined) => void
}) {
  const { t } = useTranslation()
  const { data: summary } = useRatingSummary(productId)
  if (!summary || summary.count === 0) return null
  const max = Math.max(...Object.values(summary.distribution), 1)
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
      <div className="flex items-baseline gap-3">
        <span className="text-4xl font-bold tracking-tight tabular">{summary.average.toFixed(1)}</span>
        <div className="flex flex-col">
          <RatingStars rating={summary.average} />
          <span className="text-xs text-muted-foreground">
            {t('reviews.basedOn', { count: summary.count })}
          </span>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t('reviews.filterHint')}</p>
      <div className="-mt-2 flex flex-col gap-1" role="group" aria-label={t('reviews.filterByRating')}>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = summary.distribution[star] ?? 0
          const active = ratingFilter === star
          return (
            <button
              key={star}
              type="button"
              aria-pressed={active}
              onClick={() => onFilter(active ? undefined : star)}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors',
                active ? 'bg-muted ring-1 ring-foreground' : 'hover:bg-muted',
              )}
            >
              <span className="w-16 shrink-0 text-xs text-muted-foreground">{t('reviews.stars', { count: star })}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-star"
                  style={{ width: `${(count / max) * 100}%` }}
                />
              </div>
              <span className="w-8 text-right text-xs text-muted-foreground tabular">{count}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ReviewItem({ productId, review }: { productId: string; review: Review }) {
  const { t } = useTranslation()
  const session = useSession()
  const isOwner = session.user?.profile.sub === review.userId
  const deleteOwn = useDeleteReview(productId)
  const deleteModeration = useDeleteReview(productId, true)

  return (
    <article className="flex flex-col gap-2 border-b border-border py-5 first:pt-0 last:border-b-0">
      <div className="flex flex-wrap items-center gap-2">
        <RatingStars rating={review.rating} size={14} />
        {review.title && <span className="text-[0.9375rem] font-semibold">{review.title}</span>}
        {review.verifiedPurchase && (
          <Badge variant="outline" className="gap-1 border-transparent bg-ok/10 text-ok">
            <BadgeCheckIcon className="size-3" />
            {t('reviews.verifiedPurchase')}
          </Badge>
        )}
      </div>
      <p className="max-w-[68ch] text-sm leading-relaxed text-foreground/90">{review.comment}</p>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground">{formatDate(review.createdAt)}</span>
        {isOwner && (
          <>
            <ReviewFormDialog
              productId={productId}
              review={review}
              trigger={
                <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
                  <PencilIcon className="size-3" />
                  {t('common.edit')}
                </Button>
              }
            />
            <ConfirmDialog
              trigger={
                <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs text-destructive">
                  <Trash2Icon className="size-3" />
                  {t('common.delete')}
                </Button>
              }
              title={t('reviews.deleteConfirmTitle')}
              body={t('reviews.deleteConfirmBody')}
              destructive
              onConfirm={() => deleteOwn.mutate(review.id)}
            />
          </>
        )}
        {!isOwner && session.admin && (
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs text-destructive">
                <ShieldXIcon className="size-3" />
                {t('reviews.moderationDelete')}
              </Button>
            }
            title={t('reviews.deleteConfirmTitle')}
            body={t('reviews.moderationConfirmBody')}
            destructive
            onConfirm={() => deleteModeration.mutate(review.id)}
          />
        )}
      </div>
    </article>
  )
}

export function ReviewsSection({ productId }: { productId: string }) {
  const { t } = useTranslation()
  const session = useSession()
  const [ratingFilter, setRatingFilter] = useState<number | undefined>(undefined)
  const [page, setPage] = useState(0)
  const { data, isLoading } = useReviews(productId, { rating: ratingFilter, page, size: 10 })
  const { data: purchase } = usePurchaseVerified(session.user?.profile.sub, productId)

  // Only verified buyers can write a review (the backend enforces it too)
  const writeButton = !session.isAuthenticated ? (
    <Button variant="outline" onClick={() => session.login()}>
      {t('reviews.loginToReview')}
    </Button>
  ) : purchase?.verified ? (
    <ReviewFormDialog
      productId={productId}
      trigger={<Button variant="outline">{t('reviews.write')}</Button>}
    />
  ) : (
    <span className="text-sm text-muted-foreground">{t('reviews.purchaseRequired')}</span>
  )

  return (
    <section className="flex flex-col gap-4" aria-label={t('reviews.title')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{t('reviews.title')}</h2>
        {writeButton}
      </div>
      <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
        <div>
          <SummaryPanel
            productId={productId}
            ratingFilter={ratingFilter}
            onFilter={(r) => {
              setRatingFilter(r)
              setPage(0)
            }}
          />
        </div>
        <div>
          {ratingFilter !== undefined && (
            <div className="mb-4 flex items-center gap-3 text-sm">
              <span>{t('reviews.showingStars', { count: ratingFilter })}</span>
              <button
                type="button"
                onClick={() => {
                  setRatingFilter(undefined)
                  setPage(0)
                }}
                className="cursor-pointer font-semibold underline hover:no-underline"
              >
                {t('reviews.showAll')}
              </button>
            </div>
          )}
          {isLoading ? (
            <div className="flex flex-col gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : !data || data.content.length === 0 ? (
            <EmptyState
              icon={MessageSquareIcon}
              title={t('reviews.empty')}
              body={t('reviews.emptyBody')}
              className="py-8"
            />
          ) : (
            <>
              {data.content.map((review) => (
                <ReviewItem key={review.id} productId={productId} review={review} />
              ))}
              <PaginationControls page={data} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>
    </section>
  )
}
