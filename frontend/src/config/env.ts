export const env = {
  apiUrl: (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8080',
  keycloakUrl: (import.meta.env.VITE_KEYCLOAK_URL as string | undefined) ?? 'http://localhost:8090',
  keycloakRealm: (import.meta.env.VITE_KEYCLOAK_REALM as string | undefined) ?? 'ecommerce',
  keycloakClientId:
    (import.meta.env.VITE_KEYCLOAK_CLIENT_ID as string | undefined) ?? 'ecommerce-app',
} as const

export const keycloakAuthority = `${env.keycloakUrl}/realms/${env.keycloakRealm}`
