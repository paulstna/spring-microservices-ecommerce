import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider } from 'react-oidc-context'
import { RouterProvider } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { userManager } from '@/auth/user-manager'
import { queryClient } from '@/lib/query-client'
import { router } from '@/router/routes'
import '@/i18n'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider
      userManager={userManager}
      onSigninCallback={() => {
        // strip code/state from the URL; CallbackPage handles the redirect
        window.history.replaceState({}, '', '/auth/callback')
      }}
    >
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <Toaster position="bottom-right" />
      </QueryClientProvider>
    </AuthProvider>
  </StrictMode>,
)
