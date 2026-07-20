export interface UserProfile {
  id: string
  username: string | null
  email: string
  firstName: string | null
  lastName: string | null
  phoneNumber: string | null
  /** ISO date (yyyy-MM-dd) */
  birthdate: string | null
  profileImageUrl: string | null
}

export interface UserProfileRequest {
  email: string
  username?: string
  firstName?: string
  lastName?: string
  phoneNumber: string
  /** ISO date (yyyy-MM-dd), must be in the past */
  birthdate: string
}
