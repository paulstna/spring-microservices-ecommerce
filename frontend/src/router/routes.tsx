import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { CallbackPage } from '@/auth/CallbackPage'
import { RequireAdmin } from '@/auth/RequireAdmin'
import { RequireAuth } from '@/auth/RequireAuth'
import { StoreLayout } from '@/components/layout/StoreLayout'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { NotFoundPage } from '@/components/shared/NotFoundPage'
import { AccountLayout } from '@/features/account/AccountLayout'
import { AddressesPage } from '@/features/account/AddressesPage'
import { CompleteProfilePage } from '@/features/account/CompleteProfilePage'
import { ProfilePage } from '@/features/account/ProfilePage'
import { SummaryPage } from '@/features/account/SummaryPage'
import { CartPage } from '@/features/cart/CartPage'
import { CatalogPage } from '@/features/catalog/CatalogPage'
import { CheckoutPage } from '@/features/checkout/CheckoutPage'
import { CheckoutResultPage } from '@/features/checkout/CheckoutResultPage'
import { HomePage } from '@/features/home/HomePage'
import { NotificationsPage } from '@/features/notifications/NotificationsPage'
import { OrderDetailPage } from '@/features/orders/OrderDetailPage'
import { OrdersPage } from '@/features/orders/OrdersPage'
import { ProductDetailPage } from '@/features/product/ProductDetailPage'

// the admin back-office is its own chunk — shoppers never download it
const AdminLayout = lazy(() =>
  import('@/features/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })),
)
const AdminDashboardPage = lazy(() =>
  import('@/features/admin/dashboard/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
)
const AdminProductsPage = lazy(() =>
  import('@/features/admin/products/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage })),
)
const ProductFormPage = lazy(() =>
  import('@/features/admin/products/ProductFormPage').then((m) => ({ default: m.ProductFormPage })),
)
const AdminInventoryPage = lazy(() =>
  import('@/features/admin/inventory/AdminInventoryPage').then((m) => ({ default: m.AdminInventoryPage })),
)
const AdminOrdersPage = lazy(() =>
  import('@/features/admin/orders/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage })),
)
const AdminOrderDetailPage = lazy(() =>
  import('@/features/admin/orders/AdminOrderDetailPage').then((m) => ({ default: m.AdminOrderDetailPage })),
)
const AdminUsersPage = lazy(() =>
  import('@/features/admin/users/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
)

export const router = createBrowserRouter([
  {
    element: <StoreLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/products', element: <CatalogPage /> },
      { path: '/products/:handle', element: <ProductDetailPage /> },
      { path: '/auth/callback', element: <CallbackPage /> },
      {
        path: '/cart',
        element: (
          <RequireAuth>
            <CartPage />
          </RequireAuth>
        ),
      },
      {
        path: '/checkout',
        element: (
          <RequireAuth>
            <CheckoutPage />
          </RequireAuth>
        ),
      },
      {
        path: '/checkout/result/:orderId',
        element: (
          <RequireAuth>
            <CheckoutResultPage />
          </RequireAuth>
        ),
      },
      {
        path: '/orders',
        element: (
          <RequireAuth>
            <OrdersPage />
          </RequireAuth>
        ),
      },
      {
        path: '/orders/:orderId',
        element: (
          <RequireAuth>
            <OrderDetailPage />
          </RequireAuth>
        ),
      },
      {
        path: '/account/complete-profile',
        element: (
          <RequireAuth>
            <CompleteProfilePage />
          </RequireAuth>
        ),
      },
      {
        path: '/account',
        element: (
          <RequireAuth>
            <AccountLayout />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <Navigate to="/account/profile" replace /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'addresses', element: <AddressesPage /> },
          { path: 'summary', element: <SummaryPage /> },
        ],
      },
      {
        path: '/notifications',
        element: (
          <RequireAuth>
            <NotificationsPage />
          </RequireAuth>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <RequireAdmin>
        <Suspense fallback={<FullPageSpinner />}>
          <AdminLayout />
        </Suspense>
      </RequireAdmin>
    ),
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: 'products', element: <AdminProductsPage /> },
      { path: 'products/new', element: <ProductFormPage /> },
      { path: 'products/:id/edit', element: <ProductFormPage /> },
      { path: 'inventory', element: <AdminInventoryPage /> },
      { path: 'orders', element: <AdminOrdersPage /> },
      { path: 'orders/:orderId', element: <AdminOrderDetailPage /> },
      { path: 'users', element: <AdminUsersPage /> },
    ],
  },
])
