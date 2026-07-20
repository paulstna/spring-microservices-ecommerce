import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-client'
import type { PageResponse } from '@/types/api'
import type {
  AdminOrderFilters,
  MyOrderFilters,
  Order,
  OrderAccountSummary,
  PlaceOrderRequest,
  UpdateOrderStatusRequest,
} from '@/types/order'
import { keys } from './query-keys'

const BASE = '/order/api/v1/orders'

export function useMyOrders(filters: MyOrderFilters) {
  return useQuery({
    queryKey: keys.orders.mine(filters),
    queryFn: ({ signal }) =>
      apiFetch<PageResponse<Order>>(`${BASE}/me`, { params: { ...filters }, signal }),
    placeholderData: keepPreviousData,
  })
}

export function useOrderSummary() {
  return useQuery({
    queryKey: keys.orders.summary,
    queryFn: ({ signal }) => apiFetch<OrderAccountSummary>(`${BASE}/me/summary`, { signal }),
  })
}

export function useOrder(orderId: string | undefined, opts?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: keys.orders.detail(orderId ?? ''),
    queryFn: ({ signal }) => apiFetch<Order>(`${BASE}/${orderId}`, { signal }),
    enabled: !!orderId,
    refetchInterval: opts?.refetchInterval,
  })
}

/** Whether the given user has a confirmed purchase of the product (gates reviews). */
export function usePurchaseVerified(userId: string | undefined, productId: string | undefined) {
  return useQuery({
    queryKey: ['orders', 'purchase-verified', userId, productId],
    queryFn: ({ signal }) =>
      apiFetch<{ verified: boolean }>(`${BASE}/purchases/exists`, {
        params: { userId, productId },
        signal,
      }),
    enabled: !!userId && !!productId,
    staleTime: 60_000,
  })
}

export function useAdminOrders(filters: AdminOrderFilters) {
  return useQuery({
    queryKey: keys.orders.adminList(filters),
    queryFn: ({ signal }) =>
      apiFetch<PageResponse<Order>>(BASE, { params: { ...filters }, signal }),
    placeholderData: keepPreviousData,
  })
}

/** Any order's detail (shipment included), without the ownership check. ADMIN only. */
export function useAdminOrder(orderId: string | undefined) {
  return useQuery({
    queryKey: keys.orders.adminDetail(orderId ?? ''),
    queryFn: ({ signal }) => apiFetch<Order>(`${BASE}/${orderId}/admin`, { signal }),
    enabled: !!orderId,
  })
}

export interface AdminOrderStats {
  totalOrders: number
  totalRevenue: number
  ordersByStatus: Partial<Record<import('@/types/enums').OrderStatus, number>>
  topProducts: { productId: string; productName: string; unitsSold: number; revenue: number }[]
}

export function useAdminOrderStats() {
  return useQuery({
    queryKey: keys.orders.adminStats,
    queryFn: ({ signal }) => apiFetch<AdminOrderStats>(`${BASE}/stats`, { signal }),
  })
}

/**
 * Checkout. The saga runs synchronously server-side: the response already
 * carries the final status (CONFIRMED or FAILED + failureReason).
 */
export function usePlaceOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: PlaceOrderRequest) => apiFetch<Order>(BASE, { method: 'POST', body }),
    // the result page renders success/failure itself
    meta: { silentError: true },
    onSuccess: async (order) => {
      qc.setQueryData(keys.orders.detail(order.orderId), order)
      if (order.status === 'CONFIRMED') {
        // the purchase went through: the cart's job is done
        try {
          await apiFetch<void>('/cart/api/v1/carts/me', { method: 'DELETE' })
        } catch {
          // non-fatal: the cart will simply still hold the items
        }
      }
      void qc.invalidateQueries({ queryKey: keys.orders.all })
      void qc.invalidateQueries({ queryKey: keys.cart })
      void qc.invalidateQueries({ queryKey: keys.notifications })
    },
  })
}

export function useCancelOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (orderId: string) =>
      apiFetch<Order>(`${BASE}/${orderId}/cancel`, { method: 'POST' }),
    meta: { successMessage: 'orders.cancelled' },
    onSuccess: (order) => {
      qc.setQueryData(keys.orders.detail(order.orderId), order)
      void qc.invalidateQueries({ queryKey: keys.orders.all })
    },
  })
}

export function useForceOrderStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ orderId, body }: { orderId: string; body: UpdateOrderStatusRequest }) =>
      apiFetch<Order>(`${BASE}/${orderId}/status`, { method: 'PATCH', body }),
    meta: { successMessage: 'admin.orders.statusUpdated' },
    onSuccess: (order) => {
      qc.setQueryData(keys.orders.detail(order.orderId), order)
      void qc.invalidateQueries({ queryKey: keys.orders.all })
    },
  })
}
