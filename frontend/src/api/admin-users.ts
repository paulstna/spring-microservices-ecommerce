import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-client'
import { keys } from './query-keys'

/**
 * User administration backed by the Keycloak Admin API, proxied by the gateway
 * at /iam/** (ADMIN role required at the gateway; Keycloak additionally checks
 * the caller's realm-management roles). Identity data (username, email, roles,
 * enabled) lives in Keycloak, not in the user microservice.
 */

const BASE = '/iam'

export interface KcUser {
  id: string
  username: string
  email?: string
  firstName?: string
  lastName?: string
  enabled: boolean
  emailVerified?: boolean
  createdTimestamp?: number
}

export interface KcRole {
  id: string
  name: string
  description?: string
}

export interface KcUserFilters {
  search?: string
  enabled?: boolean
  first?: number
  max?: number
}

export function useKcUsers(filters: KcUserFilters) {
  return useQuery({
    queryKey: keys.kcUsers.list({ ...filters }),
    queryFn: ({ signal }) =>
      apiFetch<KcUser[]>(`${BASE}/users`, {
        params: {
          search: filters.search,
          enabled: filters.enabled,
          first: filters.first ?? 0,
          max: filters.max ?? 20,
          briefRepresentation: true,
        },
        signal,
      }),
    placeholderData: keepPreviousData,
  })
}

export function useKcUsersCount(search?: string) {
  return useQuery({
    queryKey: keys.kcUsers.count(search ?? ''),
    queryFn: ({ signal }) =>
      apiFetch<number>(`${BASE}/users/count`, { params: { search }, signal }),
  })
}

export function useKcUser(userId: string | undefined) {
  return useQuery({
    queryKey: keys.kcUsers.detail(userId ?? ''),
    queryFn: ({ signal }) => apiFetch<KcUser>(`${BASE}/users/${userId}`, { signal }),
    enabled: !!userId,
  })
}

export function useKcUserRoles(userId: string | undefined) {
  return useQuery({
    queryKey: keys.kcUsers.roles(userId ?? ''),
    queryFn: ({ signal }) =>
      apiFetch<KcRole[]>(`${BASE}/users/${userId}/role-mappings/realm`, { signal }),
    enabled: !!userId,
  })
}

/** The realm's assignable roles (USER, ADMIN, plus Keycloak's built-ins). */
export function useRealmRoles() {
  return useQuery({
    queryKey: keys.kcUsers.realmRoles,
    queryFn: ({ signal }) => apiFetch<KcRole[]>(`${BASE}/roles`, { signal }),
    staleTime: 5 * 60_000,
  })
}

/**
 * Keycloak's PUT /users/{id} replaces the representation, so callers must send
 * the full current user with the changed fields merged in.
 */
export function useUpdateKcUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ user, patch }: { user: KcUser; patch: Partial<KcUser> }) =>
      apiFetch<void>(`${BASE}/users/${user.id}`, { method: 'PUT', body: { ...user, ...patch } }),
    meta: { successMessage: 'admin.users.updated' },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.kcUsers.all }),
  })
}

export function useAssignRealmRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: KcRole }) =>
      apiFetch<void>(`${BASE}/users/${userId}/role-mappings/realm`, {
        method: 'POST',
        body: [{ id: role.id, name: role.name }],
      }),
    meta: { successMessage: 'admin.users.rolesUpdated' },
    onSuccess: (_d, { userId }) =>
      qc.invalidateQueries({ queryKey: keys.kcUsers.roles(userId) }),
  })
}

export function useRemoveRealmRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: KcRole }) =>
      apiFetch<void>(`${BASE}/users/${userId}/role-mappings/realm`, {
        method: 'DELETE',
        body: [{ id: role.id, name: role.name }],
      }),
    meta: { successMessage: 'admin.users.rolesUpdated' },
    onSuccess: (_d, { userId }) =>
      qc.invalidateQueries({ queryKey: keys.kcUsers.roles(userId) }),
  })
}
