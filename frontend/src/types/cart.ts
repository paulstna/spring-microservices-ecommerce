export interface CartItem {
  productId: string
  productName: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface Cart {
  userId: string
  items: CartItem[]
  totalAmount: number
  updatedAt: string
}

export interface CartItemRequest {
  productId: string
  productName: string
  quantity: number
  unitPrice: number
}
