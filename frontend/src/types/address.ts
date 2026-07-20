export interface Address {
  id: string
  alias: string
  street: string
  city: string
  state: string
  postalCode: string
  countryCode: string
  instructions: string | null
  isDefault: boolean
}

export interface AddressRequest {
  alias: string
  street: string
  city: string
  state: string
  postalCode: string
  /** ISO 3166-1 alpha-2, exactly 2 characters */
  countryCode: string
  instructions?: string
  isDefault?: boolean
}
