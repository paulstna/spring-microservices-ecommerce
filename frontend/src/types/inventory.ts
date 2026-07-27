import type { PageParams } from './api'
import type { StockStatus } from './enums'

export interface InventoryItem {
  inventoryId: string
  productId: string
  productName: string | null
  /** Only `POST /inventory/check` fills this in — it answers "enough for this
   *  reservation?", so every other endpoint leaves it null. */
  stockStatus: StockStatus | null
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
