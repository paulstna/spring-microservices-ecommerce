import type { PageParams } from './api'
import type { OrderFailureReason, OrderStatus } from './enums'

export interface OrderItemRequest {
  productId: string
  productName: string
  quantity: number
  unitPrice: number
}

export interface PlaceOrderRequest {
  currency: string
  recipientName: string
  street: string
  city: string
  state?: string
  postalCode: string
  country: string
  paymentMethod: string
  items: OrderItemRequest[]
}

export interface OrderItem {
  productId: string
  productName: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface ShipmentInfo {
  status: string | null
  trackingNumber: string | null
  estimatedDeliveryDate: string | null
}

export interface Order {
  orderId: string
  userId: string
  status: OrderStatus
  totalAmount: number
  currency: string
  recipientName: string
  street: string
  city: string
  state: string | null
  postalCode: string
  country: string
  paymentMethod: string
  failureReason: OrderFailureReason | null
  items: OrderItem[]
  createdAt: string
  updatedAt: string
  shipmentInfo: ShipmentInfo | null
}

export interface OrderAccountSummary {
  totalOrders: number
  totalSpent: number
  lastOrderAt: string | null
  ordersByStatus: Partial<Record<OrderStatus, number>>
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus
  failureReason?: OrderFailureReason
}

export interface MyOrderFilters extends PageParams {
  status?: OrderStatus
  /** ISO date (yyyy-MM-dd) */
  from?: string
  to?: string
}

export interface AdminOrderFilters extends MyOrderFilters {
  userId?: string
}
