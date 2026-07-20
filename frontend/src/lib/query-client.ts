import { MutationCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import i18n from '@/i18n'
import { ApiError } from './api-error'

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Set when the caller shows its own error UI */
      silentError?: boolean
      /** i18n key toasted on success */
      successMessage?: string
    }
  }
}

export function errorMessageFor(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message || i18n.t('errors.generic')
  }
  if (error instanceof TypeError) {
    // fetch network failure
    return i18n.t('errors.network')
  }
  return i18n.t('errors.generic')
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          return false
        }
        return failureCount < 2
      },
    },
  },
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      if (mutation.meta?.silentError) return
      toast.error(errorMessageFor(error))
    },
    onSuccess: (_data, _variables, _context, mutation) => {
      if (mutation.meta?.successMessage) {
        toast.success(i18n.t(mutation.meta.successMessage))
      }
    },
  }),
})
