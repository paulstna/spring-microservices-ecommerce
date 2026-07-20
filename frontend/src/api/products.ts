import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-client'
import type { PageResponse } from '@/types/api'
import type { AdminProductFilters, Facet, Product, ProductFilters, ProductRequest } from '@/types/product'
import { keys } from './query-keys'

const BASE = '/inventory/api/v1/products'

export function useProducts(filters: ProductFilters) {
  return useQuery({
    queryKey: keys.products.list(filters),
    queryFn: ({ signal }) =>
      apiFetch<PageResponse<Product>>(BASE, { params: { ...filters }, signal }),
    placeholderData: keepPreviousData,
  })
}

export function useAdminProducts(filters: AdminProductFilters) {
  return useQuery({
    queryKey: keys.products.adminList(filters),
    queryFn: ({ signal }) =>
      apiFetch<PageResponse<Product>>(`${BASE}/admin`, { params: { ...filters }, signal }),
    placeholderData: keepPreviousData,
  })
}

export function useProduct(productId: string | undefined) {
  return useQuery({
    queryKey: keys.products.detail(productId ?? ''),
    queryFn: ({ signal }) => apiFetch<Product>(`${BASE}/${productId}`, { signal }),
    enabled: !!productId,
  })
}

export function useProductBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: keys.products.bySlug(slug ?? ''),
    queryFn: ({ signal }) => apiFetch<Product>(`${BASE}/slug/${slug}`, { signal }),
    enabled: !!slug,
  })
}

export function useRelatedProducts(productId: string | undefined) {
  return useQuery({
    queryKey: keys.products.related(productId ?? ''),
    queryFn: ({ signal }) => apiFetch<Product[]>(`${BASE}/${productId}/related`, { signal }),
    enabled: !!productId,
  })
}

export function useCategories() {
  return useQuery({
    queryKey: keys.products.categories,
    queryFn: ({ signal }) => apiFetch<Facet[]>(`${BASE}/categories`, { signal }),
    staleTime: 5 * 60_000,
  })
}

export function useBrands() {
  return useQuery({
    queryKey: keys.products.brands,
    queryFn: ({ signal }) => apiFetch<Facet[]>(`${BASE}/brands`, { signal }),
    staleTime: 5 * 60_000,
  })
}

export function useCreateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ProductRequest) => apiFetch<Product>(BASE, { method: 'POST', body }),
    meta: { successMessage: 'admin.products.created' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.products.all }),
  })
}

export function useUpdateProduct(productId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ProductRequest) =>
      apiFetch<Product>(`${BASE}/${productId}`, { method: 'PUT', body }),
    meta: { successMessage: 'admin.products.updated' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.products.all }),
  })
}

export function useActivateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (productId: string) =>
      apiFetch<Product>(`${BASE}/${productId}/activate`, { method: 'PUT' }),
    meta: { successMessage: 'admin.products.activated' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.products.all }),
  })
}

export function useDeactivateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (productId: string) =>
      apiFetch<void>(`${BASE}/${productId}`, { method: 'DELETE' }),
    meta: { successMessage: 'admin.products.deactivated' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.products.all }),
  })
}
