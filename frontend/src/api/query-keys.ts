import type { AdminOrderFilters, MyOrderFilters } from '@/types/order'
import type { AdminProductFilters, ProductFilters } from '@/types/product'
import type { InventoryFilters } from '@/types/inventory'
import type { ReviewFilters } from '@/types/review'

export const keys = {
  products: {
    all: ['products'] as const,
    list: (filters: ProductFilters) => ['products', 'list', filters] as const,
    adminList: (filters: AdminProductFilters) => ['products', 'admin', filters] as const,
    detail: (id: string) => ['products', 'detail', id] as const,
    bySlug: (slug: string) => ['products', 'slug', slug] as const,
    related: (id: string) => ['products', 'related', id] as const,
    categories: ['products', 'categories'] as const,
    brands: ['products', 'brands'] as const,
  },
  reviews: {
    all: (productId: string) => ['reviews', productId] as const,
    list: (productId: string, filters: ReviewFilters) => ['reviews', productId, 'list', filters] as const,
    summary: (productId: string) => ['reviews', productId, 'summary'] as const,
  },
  cart: ['cart'] as const,
  orders: {
    all: ['orders'] as const,
    mine: (filters: MyOrderFilters) => ['orders', 'mine', filters] as const,
    summary: ['orders', 'summary'] as const,
    detail: (orderId: string) => ['orders', 'detail', orderId] as const,
    adminList: (filters: AdminOrderFilters) => ['orders', 'admin', filters] as const,
    adminDetail: (orderId: string) => ['orders', 'admin-detail', orderId] as const,
    adminStats: ['orders', 'admin-stats'] as const,
  },
  kcUsers: {
    all: ['kc-users'] as const,
    list: (filters: Record<string, unknown>) => ['kc-users', 'list', filters] as const,
    detail: (userId: string) => ['kc-users', 'detail', userId] as const,
    roles: (userId: string) => ['kc-users', 'roles', userId] as const,
    realmRoles: ['kc-users', 'realm-roles'] as const,
    count: (search: string) => ['kc-users', 'count', search] as const,
  },
  profile: ['profile'] as const,
  addresses: ['addresses'] as const,
  notifications: ['notifications'] as const,
  inventory: {
    all: ['inventory'] as const,
    list: (filters: InventoryFilters) => ['inventory', 'list', filters] as const,
    byProduct: (productId: string) => ['inventory', 'product', productId] as const,
  },
} as const
