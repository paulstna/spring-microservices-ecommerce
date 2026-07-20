import type { ErrorResponse } from '@/types/api'

export class ApiError extends Error {
  readonly status: number
  readonly errorCode: number | null
  readonly apiPath: string | null

  constructor(status: number, message: string, body?: Partial<ErrorResponse>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errorCode = body?.errorCode ?? null
    this.apiPath = body?.apiPath ?? null
  }

  static async fromResponse(res: Response): Promise<ApiError> {
    let body: Partial<ErrorResponse> | undefined
    try {
      body = (await res.json()) as Partial<ErrorResponse>
    } catch {
      // non-JSON error body (e.g. gateway 401 with empty body)
    }
    return new ApiError(res.status, body?.errorMessage ?? `HTTP ${res.status}`, body)
  }
}

export function isApiError(error: unknown, status?: number): error is ApiError {
  return error instanceof ApiError && (status === undefined || error.status === status)
}
