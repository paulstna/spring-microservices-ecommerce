import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-client'
import type { DeliveryStatus } from '@/types/enums'
import { keys } from './query-keys'

/**
 * The only delivery route exposed at the edge (ADMIN). The shopper sees the
 * result through the order's embedded shipmentInfo.
 */
export function useUpdateDeliveryStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: DeliveryStatus }) =>
      apiFetch(`/delivery/api/v1/deliveries/${orderId}/status`, {
        method: 'PATCH',
        body: { status },
      }),
    meta: { successMessage: 'admin.orders.deliveryUpdated' },
    onSuccess: (_data, { orderId }) => {
      void qc.invalidateQueries({ queryKey: keys.orders.detail(orderId) })
      void qc.invalidateQueries({ queryKey: keys.orders.all })
    },
  })
}
