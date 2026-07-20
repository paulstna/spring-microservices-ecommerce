import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-client'
import type { AppNotification } from '@/types/notification'
import { keys } from './query-keys'

const BASE = '/notification/api/v1/notifications'

/** Notifications arrive asynchronously via Kafka, hence the polling. */
export function useNotifications(enabled = true) {
  return useQuery({
    queryKey: keys.notifications,
    queryFn: ({ signal }) => apiFetch<AppNotification[]>(`${BASE}/me`, { signal }),
    enabled,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  })
}

export function useMarkNotificationRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (notificationId: string) =>
      apiFetch<AppNotification>(`${BASE}/${notificationId}/read`, { method: 'PATCH' }),
    onMutate: async (notificationId) => {
      await qc.cancelQueries({ queryKey: keys.notifications })
      const previous = qc.getQueryData<AppNotification[]>(keys.notifications)
      if (previous) {
        qc.setQueryData<AppNotification[]>(
          keys.notifications,
          previous.map((n) =>
            n.id === notificationId && !n.readAt
              ? { ...n, readAt: new Date().toISOString() }
              : n,
          ),
        )
      }
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) qc.setQueryData(keys.notifications, context.previous)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.notifications }),
  })
}
