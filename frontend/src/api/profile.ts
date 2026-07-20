import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-client'
import { isApiError } from '@/lib/api-error'
import type { UserProfile, UserProfileRequest } from '@/types/profile'
import { keys } from './query-keys'

const BASE = '/user/api/v1/profiles'

/**
 * 404 means "no local profile yet" (first login) — an expected state the
 * bootstrap flow reacts to, not an error to retry or toast.
 */
export function useProfile(enabled = true) {
  return useQuery({
    queryKey: keys.profile,
    queryFn: async ({ signal }) => {
      try {
        return await apiFetch<UserProfile>(`${BASE}/me`, { signal })
      } catch (error) {
        if (isApiError(error, 404)) return null
        throw error
      }
    },
    enabled,
    staleTime: 5 * 60_000,
  })
}

export function useCreateProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: UserProfileRequest) =>
      apiFetch<UserProfile>(BASE, { method: 'POST', body }),
    meta: { successMessage: 'account.profileCreated' },
    onSuccess: (profile) => qc.setQueryData(keys.profile, profile),
  })
}

export function useUpdateProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: UserProfileRequest) =>
      apiFetch<UserProfile>(`${BASE}/me`, { method: 'PUT', body }),
    meta: { successMessage: 'account.profileSaved' },
    onSuccess: (profile) => qc.setQueryData(keys.profile, profile),
  })
}

export function useDeleteProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch<void>(`${BASE}/me`, { method: 'DELETE' }),
    onSuccess: () => qc.removeQueries({ queryKey: keys.profile }),
  })
}
