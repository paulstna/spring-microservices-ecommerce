import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-client'
import type { Address, AddressRequest } from '@/types/address'
import { keys } from './query-keys'

const BASE = '/user/api/v1/profiles/me/addresses'

export function useAddresses(enabled = true) {
  return useQuery({
    queryKey: keys.addresses,
    queryFn: ({ signal }) => apiFetch<Address[]>(BASE, { signal }),
    enabled,
  })
}

export function useCreateAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: AddressRequest) => apiFetch<Address>(BASE, { method: 'POST', body }),
    meta: { successMessage: 'account.addressSaved' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.addresses }),
  })
}

export function useUpdateAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ addressId, body }: { addressId: string; body: AddressRequest }) =>
      apiFetch<Address>(`${BASE}/${addressId}`, { method: 'PUT', body }),
    meta: { successMessage: 'account.addressSaved' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.addresses }),
  })
}

export function useSetDefaultAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (addressId: string) =>
      apiFetch<Address>(`${BASE}/${addressId}/default`, { method: 'PUT' }),
    meta: { successMessage: 'account.defaultUpdated' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.addresses }),
  })
}

export function useDeleteAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (addressId: string) =>
      apiFetch<void>(`${BASE}/${addressId}`, { method: 'DELETE' }),
    meta: { successMessage: 'account.addressDeleted' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.addresses }),
  })
}
