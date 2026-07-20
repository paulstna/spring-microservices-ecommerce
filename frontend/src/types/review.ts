import type { PageParams } from './api'

export interface Review {
  id: string
  productId: string
  userId: string
  rating: number
  title: string | null
  comment: string
  verifiedPurchase: boolean
  createdAt: string
  updatedAt: string
}

export interface ReviewRequest {
  rating: number
  title?: string
  comment: string
}

export interface RatingSummary {
  average: number
  count: number
  /** Star (1-5) -> number of reviews */
  distribution: Record<number, number>
}

export interface ReviewFilters extends PageParams {
  rating?: number
}
