import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-client'
import type { Cart, CartItemRequest } from '@/types/cart'
import { keys } from './query-keys'

const BASE = '/cart/api/v1/carts/me'

export function useCart(enabled = true) {
  return useQuery({
    queryKey: keys.cart,
    queryFn: ({ signal }) => apiFetch<Cart>(BASE, { signal }),
    enabled,
  })
}

export function useAddToCart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (item: CartItemRequest) =>
      apiFetch<Cart>(`${BASE}/items`, { method: 'POST', body: item }),
    meta: { successMessage: 'product.addedToCart' },
    onSuccess: (cart) => qc.setQueryData(keys.cart, cart),
  })
}

/**
 * Optimistic: the cart page updates quantities instantly and rolls back if the
 * backend rejects the change.
 */
export function useUpdateCartItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      apiFetch<Cart>(`${BASE}/items/${productId}`, { method: 'PUT', body: { quantity } }),
    onMutate: async ({ productId, quantity }) => {
      await qc.cancelQueries({ queryKey: keys.cart })
      const previous = qc.getQueryData<Cart>(keys.cart)
      if (previous) {
        const items = previous.items
          .map((it) =>
            it.productId === productId
              ? { ...it, quantity, subtotal: it.unitPrice * quantity }
              : it,
          )
          .filter((it) => it.quantity > 0)
        qc.setQueryData<Cart>(keys.cart, {
          ...previous,
          items,
          totalAmount: items.reduce((sum, it) => sum + it.subtotal, 0),
        })
      }
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) qc.setQueryData(keys.cart, context.previous)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.cart }),
  })
}

export function useRemoveCartItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (productId: string) =>
      apiFetch<Cart>(`${BASE}/items/${productId}`, { method: 'DELETE' }),
    // the cart line toasts its own confirmation, with an undo
    onMutate: async (productId) => {
      await qc.cancelQueries({ queryKey: keys.cart })
      const previous = qc.getQueryData<Cart>(keys.cart)
      if (previous) {
        const items = previous.items.filter((it) => it.productId !== productId)
        qc.setQueryData<Cart>(keys.cart, {
          ...previous,
          items,
          totalAmount: items.reduce((sum, it) => sum + it.subtotal, 0),
        })
      }
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) qc.setQueryData(keys.cart, context.previous)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.cart }),
  })
}

export function useClearCart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch<void>(BASE, { method: 'DELETE' }),
    meta: { successMessage: 'cart.cleared' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.cart }),
  })
}
