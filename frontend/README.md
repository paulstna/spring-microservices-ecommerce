# VOLTAJE — frontend

React SPA for the spring-microservices-ecommerce backend: a gaming-hardware store (catalog, cart, synchronous saga checkout, orders with shipment tracking, notifications, profile/addresses) plus an `/admin` back-office (sales dashboard, products, inventory, orders, deliveries, and user management) gated by the Keycloak `ADMIN` realm role.

User administration talks to the Keycloak Admin API through the gateway's `/iam/**` proxy route: the gateway requires the `ADMIN` role and Keycloak additionally checks the caller's `realm-management` client roles (granted to the seed `admin` user in the realm export).

## Stack

- Vite + React 19 + TypeScript (strict), React Router v7
- TanStack Query v5 for all server state (per-domain hooks in `src/api/`)
- Keycloak OIDC via `react-oidc-context` + `oidc-client-ts` — Authorization Code + PKCE, silent renew with the refresh token
- Tailwind CSS v4 + shadcn/ui, custom dark-only theme (Chakra Petch / Inter / JetBrains Mono)
- react-hook-form + zod (validation mirrors the backend DTO constraints)
- react-i18next — Spanish (default) and English

## Running locally

1. Start the backend stack from the repo root (gateway on :8080, Keycloak on :8090, dev seed data):

   ```bash
   make up
   ```

2. Start the SPA:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. Open http://localhost:5173 — the port matters: CORS (`CORS_ALLOWED_ORIGINS`) and the Keycloak client redirect URIs are preconfigured for it.

Seed users: `paul` / `paul` (shopper) and `admin` / `admin` (shopper + `/admin`).

The inventory service seeds a demo hardware catalog (19 products across componentes,
periféricos, monitores, laptops and almacenamiento) whenever the catalog is empty — in
dev and prod alike; set `SEED_CATALOG=false` to disable it.

### Self-registration

`docker/*/keycloak/realm-export.json` sets `registrationAllowed: true` with `USER` as default role, so "Crear cuenta" works out of the box on a fresh stack. If your Keycloak volume predates that change, recreate the container (`make down && make up`) or toggle it in the admin console (realm **ecommerce** → Login → User registration).

After the first login the app detects the missing local profile (404 on `GET /user/api/v1/profiles/me`) and walks the user through creating it.

## Environment

`.env.development` (see `.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080` | Gateway base URL (only public entry point) |
| `VITE_KEYCLOAK_URL` | `http://localhost:8090` | Keycloak base URL |
| `VITE_KEYCLOAK_REALM` | `ecommerce` | Realm |
| `VITE_KEYCLOAK_CLIENT_ID` | `ecommerce-app` | Public SPA client (PKCE) |

## How auth works

- Login redirects to Keycloak (`ecommerce-app`, code + PKCE S256); `/auth/callback` finishes the flow and returns to the original page.
- Every API call sends `Authorization: Bearer <access_token>`; `src/lib/api-client.ts` silently renews the token when it is about to expire and retries once on 401.
- The app never sends a user id — the gateway derives identity from the JWT `sub` claim. Roles come from `realm_access.roles` in the access token.
- The simulated payment declines totals above 999,999 — useful to demo a failed checkout (`PAYMENT_FAILED`).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on :5173 |
| `npm run build` | Typecheck (`tsc -b`) + production build |
| `npm run lint` | oxlint |
| `npm run preview` | Serve the production build |

## Structure

```
src/
  api/          fetchers + TanStack Query hooks per backend domain
  auth/         UserManager singleton, session hook, route guards, callback
  components/   ui (shadcn), layout (store header / admin sidebar), shared
  features/     home, catalog, product, reviews, cart, checkout, orders,
                account, notifications, admin/{dashboard,products,inventory,orders,users}
  i18n/         es.json / en.json
  lib/          api-client, api-error, query-client, format
  types/        TypeScript mirrors of the backend DTOs and enums
```
