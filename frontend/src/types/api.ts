export interface ErrorResponse {
  apiPath: string
  errorCode: number
  errorMessage: string
  errorTime: string
}

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  hasNext: boolean
}

export interface PageParams {
  page?: number
  size?: number
  /** Spring format: "field,asc" | "field,desc" */
  sort?: string
}
