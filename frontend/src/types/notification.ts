import type { NotificationType } from './enums'

export interface AppNotification {
  id: string
  orderId: string | null
  userId: string
  type: NotificationType
  message: string
  readAt: string | null
  createdAt: string
}
