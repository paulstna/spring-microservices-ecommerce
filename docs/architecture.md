# Architecture

Ten Spring Boot 4 services on Spring Cloud 2025, each its own Maven project with its own
lifecycle. There is no aggregator POM on purpose: a module you can only build from the root
is not independently deployable, whatever the diagram says.

In front of them is one more deployable that is not a Spring service at all: **VOLTAJE**, a
React SPA that talks to the same public API as everything else. It gets its own section
[below](#the-browser-client).

![Architecture overview](architecture/architecture-overview.png)

## The services

Seven carry the domain:

| Service | Owns | Storage |
|---|---|---|
| `inventory` | Catalog, stock levels, reservations, reviews | PostgreSQL |
| `order` | Orders and the checkout saga | PostgreSQL |
| `payment` | Authorise, capture, refund | PostgreSQL |
| `delivery` | Shipments and tracking | PostgreSQL |
| `user` | Profiles and addresses | PostgreSQL |
| `notification` | Notifications, driven by events | PostgreSQL |
| `cart` | The shopping cart | Redis |

The cart is in Redis rather than a relational database because a cart is a short-lived,
single-key, read-modify-write document with no relationships and no reporting needs. It is
the one piece of state where losing a row is an inconvenience rather than an incident.

Three carry the infrastructure:

| Service | Role |
|---|---|
| `gateway-server` | The only door in. Routing, JWT validation, RBAC, identity, CORS |
| `config-server` | Serves every service's configuration |
| `eureka-server` | Service discovery |

Only five services are reachable from outside — `order`, `inventory`, `cart`, `user`,
`notification`. `payment` and `delivery` have no gateway route: they exist to be called by
the saga. The one exception is the shipment status update, which an operator needs, and it
is routed and gated to `ADMIN`.

They find each other through Eureka rather than hard-coded hosts, which is what lets the
gateway route by service name and the saga's Feign clients load-balance:

[![The Eureka registry with every service registered](img/eureka-registry.png)](img/eureka-registry.png)

### Who calls whom

Synchronously, over Feign, there are exactly four service-to-service calls:

| From | To | Why |
|---|---|---|
| `order` | `inventory`, `payment`, `delivery` | The saga's five forward steps and their compensations |
| `inventory` | `order` | "Has this user actually bought this product?" before accepting a review |

That last one is the only call that goes *back* up the chain, and the overview diagram does
not draw it — it would cross the whole picture for one endpoint. It is also the reason
`order` exposes an internal `GET /purchases/exists`, which keeps its `userId` parameter
because the caller is a service, not a browser.

`cart` calls nobody. It stores the product name and price on the item when you add it, so a
cart neither blocks stock nor holds a price — the saga is what checks both at checkout. That
is why the cart keeps working when `inventory` is down.

Two more edges the diagram leaves implicit: every service reads its configuration from
`config-server` at startup, and registers itself with `eureka-server`. Drawing twenty arrows
for that would bury the ones that matter.

## Checkout: the saga

A checkout touches four services. There is no distributed transaction, so the order service
orchestrates the steps and undoes them itself when one fails.

![Checkout saga](architecture/orchestrated-saga-flow.png)

The diagram shows the three steps that can fail and be compensated, which is the shape worth
seeing at a glance. The forward path is five calls:

| # | Step | On failure |
|---|---|---|
| 1 | `reserve` stock, per item | Release whatever was already reserved → `OUT_OF_STOCK` |
| 2 | `authorize` the payment | Release the stock → `PAYMENT_FAILED` |
| 3 | `capture` the payment | Throws — see below → `SAGA_ERROR` |
| 4 | `createShipment` | Refund the payment, release the stock → `DELIVERY_FAILED` |
| 5 | `confirm` the reservation | Logged for reconciliation; the order still confirms |

Steps 3 and 5 are the ones the diagram leaves out, and they are worth knowing about:

- **`capture` sits between the authorisation and the shipment**, not after it. It is the only
  forward step whose result is never inspected.
- **`confirm` turns the reservations into a real stock decrement** once the shipment exists.
  If it fails the order is still confirmed and the failure is logged, because the customer has
  paid and has a shipment — refusing the order at that point would be worse than a stock count
  that needs reconciling.

The diagram also omits the fourth failure mode, `SAGA_ERROR`: anything unexpected — including
a `capture` that throws — unwinds through the same handler, which refunds if the payment was
authorised, releases the stock, and fails the order.

The orchestrator never talks to the three services directly. It goes through `SagaClient`,
which is the resilience boundary: every forward call sits behind its own circuit breaker,
and every breaker has a fallback that returns a *deterministic failure result* rather than
throwing. That distinction is the whole design. If a fallback threw, the saga would unwind
through an exception path and the compensation logic would have to be duplicated in a catch
block. Because the fallback returns "payment declined", an unreachable payment service and
a genuinely declined card take exactly the same road out of the system, and there is only
one road to test.

`capture` is the exception: it has a breaker but deliberately no fallback. Its result is
never inspected — the saga moves straight on to creating the shipment — so a fallback
returning "failed" would be indistinguishable from success and the order would ship goods
that were never charged. Without one it throws, the outer handler refunds and releases, and
the order fails as `SAGA_ERROR`.

Compensating calls are retried with exponential backoff, because a compensation that fails
leaves the system genuinely inconsistent — reserved stock nobody owns, or a charge with no
order. Retrying is the difference between a transient blip and a support ticket.

A compensated checkout, as it actually appears in Tempo — the forward path up to
`deliveries`, then `payments/refund` and `inventory/release` on the way back out, then the
failure published to Kafka and consumed by `notification`:

[![A compensated checkout, span by span](img/tempo-compensated-trace.png)](img/tempo-compensated-trace.png)

## Events

Three topics, all keyed by order id:

| Topic | Published by | On |
|---|---|---|
| `order-confirmed` | `order` | The saga completing |
| `order-failed` | `order` | The saga compensating |
| `shipment-status-changed` | `delivery` | Every shipment status transition |

![Event-driven notifications](architecture/event-driven-notifications-flow.png)

`notification` consumes all three. The publishers do not know it exists and do not wait for
it — a checkout must not get slower, or fail, because a notification could not be written.
This is the one place where eventual consistency is not a compromise but the point.

The two kinds of event are different in shape, and the difference is worth naming. An order
event is terminal: it happens once and closes the story. A shipment event is one step in a
lifecycle of eight states, most of which are operational detail — the buyer is told when the
parcel ships and when it arrives, and the consumer drops the rest. Filtering on the consumer
side keeps that judgement in the service that owns the inbox, and leaves the topic as a
faithful record of what happened for whoever subscribes next.

Trace context propagates through the Kafka headers, so a checkout and the notification it
caused are one trace end to end, across the broker.

## Data

Every service owns its schema and nobody reaches into anyone else's. In the production
stack that is literal: six separate PostgreSQL instances, each with its own volume,
migrated by Flyway, with Hibernate set to `validate` so a service refuses to start against
a schema it does not recognise.

The development stack runs H2 in memory instead, which makes it start in seconds but hides
anything PostgreSQL-specific — see [decisions](decisions.md#dev-runs-h2-and-that-has-a-cost).

## The edge

Everything enters through the gateway, which:

- validates the JWT against Keycloak and maps realm roles onto Spring Security authorities;
- authorises each route by role, so `payment` and `delivery` have no public route at all and
  the admin back-office is gated to `ADMIN`;
- **establishes who the caller is**, deriving the user id from the token's `sub` claim and
  overwriting anything the client sent under that header;
- generates a correlation id when one is missing;
- answers CORS preflights, so a browser front end can call the API;
- proxies the Keycloak Admin API under `/iam/**` for the back-office's user
  administration. The route is gated to `ADMIN` at the gateway, and Keycloak checks the
  caller again — the token must also carry the `realm-management` client roles, which only
  the seeded admin user has.

The services trust that user id header, which is only safe because the gateway is the only
way in and it rewrites it unconditionally. That is the load-bearing assumption of the whole
authorization model, and it used to be false: see
[decisions](decisions.md#identity-comes-from-the-token-not-the-caller).

Being the only door in also means it is the only place to read the API from. Every service's
OpenAPI document is aggregated behind `http://localhost:8080/swagger-ui.html`, picked from
the dropdown:

[![Swagger UI at the gateway, showing the order service](img/swagger-gateway.png)](img/swagger-gateway.png)

## The browser client

[`frontend/`](../frontend/README.md) is a React SPA — Vite, TypeScript, TanStack Query for
every piece of server state. It has no server of its own: it is static assets plus the
gateway. No BFF, no SSR, no session cookie, no API routes of its own to keep in sync. The
whole client is one bundle with the back-office split out, so a shopper never downloads
`/admin`.

That means the browser is a first-class API client, and everything the API assumes about
callers has to be true of it too.

### Logging in

Authentication does **not** go through the gateway. The SPA talks to Keycloak directly and
to the gateway with what Keycloak gave it:

1. The user hits a protected route. The SPA redirects to Keycloak's authorization endpoint
   with `response_type=code`, `client_id=ecommerce-app` and a PKCE challenge
   (`code_challenge_method=S256`).
2. Keycloak authenticates the user and redirects back to `/auth/callback` with a code.
3. The SPA exchanges the code — plus the verifier that never left the browser — for an
   access token and a refresh token.
4. Every API call carries `Authorization: Bearer <access token>`. The gateway validates it
   against Keycloak's JWKS.

PKCE is not decoration here. The client is public — there is no secret to put in a bundle
anyone can read — so the code alone must not be enough to redeem a token. The verifier is
what makes an intercepted redirect useless. The client that supports the password grant is a
*different* one, used only by Postman and scripts: see
[decisions](decisions.md#two-keycloak-clients).

Access tokens last five minutes — the realm does not override Keycloak's default. Renewal is
belt and braces: `src/auth/user-manager.ts` refreshes a token that is within ten seconds of
expiring before a call goes out, and `src/lib/api-client.ts` renews once and retries if a
call comes back 401 anyway. Either way a token expiring mid-session costs a round trip, not
a logout.

### What it deliberately does not do

- **It never sends a user id.** Not in a header, not in a path, not in a body. The gateway
  derives identity from the token's `sub` and overwrites anything else. Every user-owned
  route is `/me`. That is the whole
  [identity decision](decisions.md#identity-comes-from-the-token-not-the-caller) seen from
  the client side.
- **Its role checks are cosmetic, on purpose.** `RequireAdmin` reads `realm_access.roles` and
  hides `/admin` from a shopper, which is a UX affordance — anyone can edit their own
  JavaScript. The enforcement is the gateway's `hasRole("ADMIN")`, and it is the only one
  that counts.
- **It does not poll a checkout.** `POST /orders` runs the saga and returns the terminal
  state, so the result page renders `CONFIRMED` or the `failureReason` from the same
  response. Notifications, which *are* asynchronous, are the thing that polls.

### The first login

A brand-new Keycloak user has no local profile, so `GET /user/api/v1/profiles/me` answers
404. That is the expected path, not a failure: the SPA reads it as "no profile yet" and
routes to a form that creates one. Worth knowing before you go hunting for a bug in the logs.

### Environment

Four variables, all pointing at things that already exist:

| Variable | Default |
|---|---|
| `VITE_API_URL` | `http://localhost:8080` — the gateway, the only backend it knows |
| `VITE_KEYCLOAK_URL` | `http://localhost:8090` |
| `VITE_KEYCLOAK_REALM` | `ecommerce` |
| `VITE_KEYCLOAK_CLIENT_ID` | `ecommerce-app` |

The dev server's port is not arbitrary: `http://localhost:5173` is what the gateway's
`CORS_ALLOWED_ORIGINS` allows and what the Keycloak client accepts as a redirect URI. Serve
it somewhere else and both have to be told.

## Configuration

Configuration lives in the config server, layered:

1. `application.yaml` — shared by every service, every profile: observability, actuator
   exposure, the log pattern that carries trace ids.
2. `{service}.yaml` — the service's own defaults.
3. `{service}-{profile}.yaml` — what differs between dev and prod.

Environment variables override all of it, which is how the production compose injects
secrets and connection strings without any of them being in git.

## Testing

182 tests. Most are unit tests around the domain, but three carry more weight than the rest:

- `OrderSagaIntegrationTest` runs the real saga against a PostgreSQL and a Kafka started as
  Testcontainers, and asserts both the happy path and a compensating one — including that
  the right event really arrived on the right topic.
- `OrderRepositoryPostgresTest` runs the repository against a real PostgreSQL with the real
  Flyway migration, because the H2 the other repository tests use is too forgiving to catch
  the kind of bug that only appears in production.
- `NotificationRepositoryPostgresTest` does the same for notifications, and inserts every
  value of the type enum. A `CHECK` constraint that has fallen behind the Java enum is
  invisible to H2 and to `ddl-auto: validate`; this test is what makes it visible.

CI builds and tests all ten modules independently on every push.
