import type { PageParams } from './api'
import type { StockStatus } from './enums'

export interface InventoryItem {
  inventoryId: string
  productId: string
  productName: string | null
  stockStatus: StockStatus
  totalStock: number
  reservedStock: number
  availableStock: number
  updatedAt: string
}

export interface InventoryRequest {
  productId: string
  quantity: number
}

export interface InventoryFilters extends PageParams {
  q?: string
  lowStock?: number
}
