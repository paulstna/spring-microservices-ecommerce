import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-client'
import type { PageResponse } from '@/types/api'
import type { RatingSummary, Review, ReviewFilters, ReviewRequest } from '@/types/review'
import { keys } from './query-keys'

const base = (productId: string) => `/inventory/api/v1/products/${productId}/reviews`

export function useReviews(productId: string, filters: ReviewFilters) {
  return useQuery({
    queryKey: keys.reviews.list(productId, filters),
    queryFn: ({ signal }) =>
      apiFetch<PageResponse<Review>>(base(productId), { params: { ...filters }, signal }),
    placeholderData: keepPreviousData,
  })
}

export function useRatingSummary(productId: string) {
  return useQuery({
    queryKey: keys.reviews.summary(productId),
    queryFn: ({ signal }) => apiFetch<RatingSummary>(`${base(productId)}/summary`, { signal }),
  })
}

function useInvalidateReviews(productId: string) {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: keys.reviews.all(productId) })
    // averageRating / reviewCount are denormalized on the product
    void qc.invalidateQueries({ queryKey: keys.products.all })
  }
}

export function useCreateReview(productId: string) {
  const invalidate = useInvalidateReviews(productId)
  return useMutation({
    mutationFn: (body: ReviewRequest) =>
      apiFetch<Review>(base(productId), { method: 'POST', body }),
    meta: { successMessage: 'reviews.created' },
    onSuccess: invalidate,
  })
}

export function useUpdateReview(productId: string) {
  const invalidate = useInvalidateReviews(productId)
  return useMutation({
    mutationFn: ({ reviewId, body }: { reviewId: string; body: ReviewRequest }) =>
      apiFetch<Review>(`${base(productId)}/${reviewId}`, { method: 'PUT', body }),
    meta: { successMessage: 'reviews.updated' },
    onSuccess: invalidate,
  })
}

export function useDeleteReview(productId: string, moderation = false) {
  const invalidate = useInvalidateReviews(productId)
  return useMutation({
    mutationFn: (reviewId: string) =>
      apiFetch<void>(
        `${base(productId)}/${reviewId}${moderation ? '/moderation' : ''}`,
        { method: 'DELETE' },
      ),
    meta: { successMessage: 'reviews.deleted' },
    onSuccess: invalidate,
  })
}
