import { getAccessToken, silentRenew } from '@/auth/user-manager'
import { env } from '@/config/env'
import { ApiError } from './api-error'

type ParamValue = string | number | boolean | undefined | null

export interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  params?: Record<string, ParamValue>
  signal?: AbortSignal
}

function buildUrl(path: string, params?: Record<string, ParamValue>): string {
  const url = new URL(path, env.apiUrl)
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value))
      }
    }
  }
  return url.toString()
}

/**
 * Single HTTP entry point for the gateway. Attaches the bearer token when a
 * session exists (public catalog endpoints work without one), renews once on
 * 401, and normalizes backend errors into ApiError.
 */
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { method = 'GET', body, params, signal } = options
  const url = buildUrl(path, params)

  const doFetch = (token: string | null) =>
    fetch(url, {
      method,
      signal,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })

  const token = await getAccessToken()
  let res = await doFetch(token)

  if (res.status === 401 && token) {
    const renewed = await silentRenew()
    if (renewed?.access_token) {
      res = await doFetch(renewed.access_token)
    }
  }

  if (!res.ok) {
    throw await ApiError.fromResponse(res)
  }
  if (res.status === 204) {
    return undefined as T
  }
  return (await res.json()) as T
}
