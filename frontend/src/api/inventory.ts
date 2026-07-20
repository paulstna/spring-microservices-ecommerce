import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-client'
import type { PageResponse } from '@/types/api'
import type { InventoryFilters, InventoryItem, InventoryRequest } from '@/types/inventory'
import { isApiError } from '@/lib/api-error'
import { keys } from './query-keys'

const BASE = '/inventory/api/v1/inventory'

export function useInventoryOverview(filters: InventoryFilters) {
  return useQuery({
    queryKey: keys.inventory.list(filters),
    queryFn: ({ signal }) =>
      apiFetch<PageResponse<InventoryItem>>(BASE, { params: { ...filters }, signal }),
    placeholderData: keepPreviousData,
  })
}

/**
 * Stock for one product (authenticated). A product with no inventory row has
 * no stock yet — the backend answers 404, surfaced here as null.
 */
export function useProductStock(productId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: keys.inventory.byProduct(productId ?? ''),
    queryFn: async ({ signal }) => {
      try {
        return await apiFetch<InventoryItem>(`${BASE}/${productId}`, { signal })
      } catch (error) {
        if (isApiError(error, 404)) return null
        throw error
      }
    },
    enabled: enabled && !!productId,
  })
}

export function useCreateInventory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: InventoryRequest) =>
      apiFetch<InventoryItem>(BASE, { method: 'POST', body }),
    meta: { successMessage: 'admin.inventory.inventoryCreated' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.inventory.all }),
  })
}

export function useDeleteInventory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (productId: string) =>
      apiFetch<void>(`${BASE}/${productId}`, { method: 'DELETE' }),
    meta: { successMessage: 'admin.inventory.inventoryDeleted' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.inventory.all }),
  })
}

export function useAddStock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      apiFetch<InventoryItem>(`${BASE}/${productId}/add`, {
        method: 'PUT',
        body: { productId, quantity },
      }),
    meta: { successMessage: 'admin.inventory.stockAdded' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.inventory.all }),
  })
}
