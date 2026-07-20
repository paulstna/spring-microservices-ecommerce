export const ORDER_STATUSES = [
  'CREATED',
  'INVENTORY_RESERVED',
  'PAYMENT_CHARGED',
  'CONFIRMED',
  'FAILED',
  'CANCELLED',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_FAILURE_REASONS = [
  'OUT_OF_STOCK',
  'PAYMENT_FAILED',
  'DELIVERY_FAILED',
  'SAGA_ERROR',
] as const
export type OrderFailureReason = (typeof ORDER_FAILURE_REASONS)[number]

export const DELIVERY_STATUSES = [
  'PENDING',
  'CREATED',
  'PREPARING',
  'SHIPPED',
  'IN_TRANSIT',
  'DELIVERED',
  'FAILED',
  'CANCELLED',
] as const
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number]

export const NOTIFICATION_TYPES = [
  'ORDER_CONFIRMED',
  'ORDER_FAILED',
  'SHIPMENT_SHIPPED',
  'SHIPMENT_DELIVERED',
] as const
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export const STOCK_STATUSES = [
  'AVAILABLE',
  'RESERVED',
  'CONFIRMED',
  'RELEASED',
  'INSUFFICIENT',
] as const
export type StockStatus = (typeof STOCK_STATUSES)[number]
