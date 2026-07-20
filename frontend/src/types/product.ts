import type { PageParams } from './api'

export interface Product {
  id: string
  name: string
  description: string
  price: number
  compareAtPrice: number | null
  category: string
  brand: string | null
  sku: string | null
  slug: string | null
  featured: boolean | null
  specs: Record<string, string> | null
  images: string[] | null
  /** Cover image (first of images), kept by the backend for compatibility */
  imageUrl: string | null
  active: boolean
  averageRating: number | null
  reviewCount: number | null
  createdAt: string
  updatedAt: string
}

export interface ProductRequest {
  name: string
  description: string
  price: number
  compareAtPrice?: number
  category: string
  brand?: string
  sku?: string
  slug?: string
  featured?: boolean
  specs?: Record<string, string>
  images?: string[]
}

export interface Facet {
  value: string
  count: number
}

export interface ProductFilters extends PageParams {
  q?: string
  category?: string
  brand?: string
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
  featured?: boolean
  minRating?: number
}

export interface AdminProductFilters extends PageParams {
  q?: string
  category?: string
  brand?: string
  active?: boolean
}
