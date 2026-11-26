# spring-microservices-ecommerce

[![CI](https://github.com/paulstna/spring-microservices-ecommerce/actions/workflows/ci.yml/badge.svg)](https://github.com/paulstna/spring-microservices-ecommerce/actions/workflows/ci.yml)

A complete e-commerce platform built on a microservices architecture: ten independently
deployable Spring Boot services — catalog and inventory, cart, orders, payments, shipping,
notifications and user accounts, plus a config server, a service registry and an API
gateway — secured end to end with Keycloak (OAuth2/OIDC).

Checkout is an **orchestrated saga** across four services: it reserves stock, takes the
payment, creates the shipment and confirms the order, and when any step fails it
compensates the ones that already succeeded — releasing the stock, refunding the charge —
then publishes the outcome to **Kafka**. Every service owns its own database, every call the
saga makes sits behind a circuit breaker, and the whole platform is observable:
metrics, traces and logs in **Grafana, Prometheus, Tempo and Loki**, cross-linked so a slow
request can be followed from a dashboard panel to its trace and its log lines.

It ships with **VOLTAJE**, a React storefront and admin back-office in
[`frontend/`](frontend/README.md) that drives the whole API — catalog, checkout, order
tracking, notifications, and an `/admin` panel with a sales dashboard, inventory and user
management — and runs with one command on Docker Compose, in a development stack and in a
production-like one with a PostgreSQL instance per service.

![Architecture overview](docs/architecture/architecture-overview.png)

## What it looks like

| | |
|---|---|
| [![Storefront](docs/img/store-home.png)](docs/img/store-home.png) | [![Back-office dashboard](docs/img/admin-dashboard.png)](docs/img/admin-dashboard.png) |
| **VOLTAJE**, the storefront — catalog, cart, and a checkout that runs the saga while you wait. | The `/admin` back-office — sales, stock, and every order the store has taken. |
| [![Grafana dashboard](docs/img/grafana-overview.png)](docs/img/grafana-overview.png) | [![Checkout trace in Tempo](docs/img/tempo-checkout-trace.png)](docs/img/tempo-checkout-trace.png) |
| Rate, errors, latency and heap per service. The diamonds on the p95 panel are exemplars. | Clicking one opens that exact request: the whole checkout span by span, Kafka hop included. |

More of the app in the [frontend README](frontend/README.md); more of the telemetry in
[the observability tour](docs/observability.md).

## Run it

There are two stacks. They publish the same ports, so **only one runs at a time**.

> Requires Docker and JDK 21.

### Development

Starts fast and keeps nothing: one in-memory H2, schema generated from the entities,
Grafana open without a login. This is the one to run first.

```bash
make up                 # build the images, then start the stack
make down               # stop it
```

### Production-like

Six PostgreSQL instances, one per service, each Flyway-migrated and validated at startup.
Every secret comes from `.env`, and Grafana has a real login. It exists because some claims
are only true when the system is actually configured that way.

```bash
cp docker/prod/.env.example docker/prod/.env   # fill in the credentials first
make up-prod
make down-prod
```

`.env` is git-ignored, so nothing real is in this repository. `CORS_ALLOWED_ORIGINS` has no
fallback in code on purpose: the gateway refuses to start rather than come up with CORS
silently misconfigured. Details in [Production considerations](docs/production.md).

### Either stack

| | |
|---|---|
| API (through the gateway) | http://localhost:8080 |
| API docs (Swagger, all services) | http://localhost:8080/swagger-ui.html |
| Grafana | http://localhost:3000 |
| Keycloak | http://localhost:8090 |
| Eureka | http://localhost:8761 |

Import [the Postman collection](docs/postman) to drive the API — start with the *Auth*
folder to get a token.

Rebuilding one service after a change, without restarting the rest:
`make rebuild svc=services/order` (development stack).

### Front end

With either stack running:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and sign in as `paul` / `paul` (shopper) or `admin` / `admin`
(shopper + back-office) — or register a new account. Details in the
[frontend README](frontend/README.md).

## What it does

A shopper browses a catalog, fills a cart and checks out. Checkout is the interesting part:
it reserves stock, authorises and captures the payment, creates a shipment and confirms the
order — across four services, with no distributed transaction to lean on.

![Checkout saga](docs/architecture/orchestrated-saga-flow.png)

The diagram shows the steps that can fail and be compensated; the full five-step path is in
[architecture](docs/architecture.md#checkout-the-saga). When a step fails, the saga
compensates the steps that already succeeded: a declined payment releases the reserved
stock, and a shipment that cannot be created refunds the charge. The outcome is published to Kafka, and the notification service reacts to it
without the order service knowing it exists.

That is not a claim you have to take on trust — it is one trace. Here a shipment could not
be created, so the saga refunds the payment, releases the stock and publishes the failure,
and the notification service picks it up on the other side of the broker:

[![A compensated checkout, span by span](docs/img/tempo-compensated-trace.png)](docs/img/tempo-compensated-trace.png)

## Engineering highlights

- **Saga orchestration with real compensation** — including a Testcontainers test that runs
  the whole thing against a real PostgreSQL and a real Kafka, and asserts the compensating
  path, not just the happy one.
- **Resilience** — circuit breakers around every downstream call, with fallbacks chosen so
  that a failure turns into a compensable outcome instead of an exception.
- **Database per service** — six PostgreSQL instances in the production stack, each
  Flyway-migrated and validated at startup.
- **The three signals, cross-linked** — a latency spike in a Grafana panel links to the
  trace of the request that caused it, and that trace links to its log lines.
  See [the tour](docs/observability.md).
- **Authorization, not just authentication** — the gateway derives the caller's identity
  from the JWT, and no user-owned resource trusts anything the client says about who it is.
  This was a fix, not a starting point: see [decisions](docs/decisions.md).
- **CI on every service**, and honest [production considerations](docs/production.md) —
  including what this deliberately does not do.

## Stack

Java 21 · Spring Boot 4 · Spring Cloud 2025 · PostgreSQL · Kafka · Redis · Keycloak
(OAuth2/OIDC) · Docker Compose · Jib · Grafana, Prometheus, Tempo, Loki, Alloy ·
React 19 + Vite + TypeScript, TanStack Query, Tailwind CSS v4 + shadcn/ui

## Documentation

| | |
|---|---|
| [Architecture](docs/architecture.md) | The services, the saga, the data, the edge |
| [Decisions](docs/decisions.md) | Why it is built this way, and what it cost |
| [Observability](docs/observability.md) | Following one slow request from a metric to its logs |
| [Production considerations](docs/production.md) | Dev vs prod, and the known trade-offs |
| [Frontend](frontend/README.md) | The React SPA: stack, auth flow, how to run it |
