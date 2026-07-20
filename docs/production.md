# Production considerations

Two stacks. `make up` is for working: it starts fast and holds nothing. `make up-prod` is a
production-like simulation, and exists because some claims are only true when the system is
actually configured that way — "database per service" means nothing while everything shares
an in-memory H2.

They share ports and container names, so only one runs at a time.

## What differs

| | Development | Production-like |
|---|---|---|
| Databases | One H2, in memory | **Six PostgreSQL**, one per service, each on its own volume |
| Schema | Generated from the entities | **Flyway migrations**, Hibernate set to `validate` |
| Secrets | Defaults in the compose file | Every one from `.env`, nothing in git |
| Grafana | Anonymous admin | Real login |
| Observability data | Ephemeral | Persistent volumes; traces and logs 7 days, metrics 30 |
| Restart policy | None | `unless-stopped` |
| Logging | `INFO` | `WARN`, with the application at `INFO` |
| Scrape interval | 15s | 30s |

The application code is identical. Everything above is configuration, which is the point:
if the two stacks needed different code, "works in production" would be a hope.

## Known trade-offs

This runs on one machine and is not deployed anywhere. Some of what a real deployment needs
is absent — deliberately, and it is worth being explicit about which.

**No TLS.** Everything is HTTP, including the tokens. On localhost that is a non-issue; on a
network it is the first thing to fix, and it changes the Keycloak configuration, the cookie
flags and the CORS origins with it.

**Actuator is public on the gateway.** `/actuator/prometheus` and `/actuator/metrics` answer
without authentication, which exposes route names, traffic volumes and JVM internals. Real
deployments put actuator on a separate management port that is not routed to the internet.
Here it costs nothing to leave open and makes the observability stack easy to inspect.

**A password-grant Keycloak client exists.** `ecommerce-testing` is there so Postman and
scripts can get a token without a browser. A real realm would not have it. It is a separate
client from the SPA's, so removing it deletes one object rather than untangling a flow.

**Single instances.** One Kafka broker, one replica of everything, `replication-factor: 1`.
Nothing here is highly available, and the saga's guarantees assume the order database is up.

**Local storage everywhere.** Tempo, Loki and Prometheus write to volumes on the host. Real
deployments use object storage and split the components; Loki and Tempo are running as
single binaries, which is fine to a point and then abruptly is not.

**No autoscaling, no orchestration.** Docker Compose, not Kubernetes. Adding Kubernetes would
demonstrate a different skill rather than improve this one, so it stays a separate exercise.

**No rate limiting.** The gateway authorises but does not throttle.

## Deferred with reasons

Two things a reviewer might notice, both judged and postponed rather than missed:

- The admin back-office is role-gated but not grouped under `/admin/**`.
- `X-paulstna-Correlation-ID` overlaps with W3C `traceparent`.

Both are in [decisions](decisions.md#deferred-deliberately).

## Operating notes

**Applying realm changes in production.** The production Keycloak keeps its realm in a
persistent database, and `--import-realm` only imports when the realm does not yet exist —
so editing `realm-export.json` silently does nothing to a stack that has already run. The
development Keycloak re-imports every start, which makes this easy to miss. To apply a
change:

```bash
docker compose stop keycloak keycloak-db
docker compose rm -f keycloak keycloak-db
docker volume rm prod_keycloak-db-data
docker compose up -d keycloak-db keycloak
```

Users are re-seeded from the file, so nothing is lost that was not already in git.

**Demo catalog.** The inventory service seeds a demo catalog (19 hardware products, with
reviews) on startup whenever the catalog is empty — in both stacks, so a fresh
production-like stack is browsable immediately. Set `SEED_CATALOG=false` on the inventory
container to start empty; because the seeder checks for existing products, it never touches
a catalog that already has data.

**Rebuilding one service.** `make rebuild svc=services/order`. A change to the config server's
files needs only the config server rebuilt; a dependency change needs the affected service
images.

**Configuration.** Copy `docker/prod/.env.example` to `docker/prod/.env` and fill it in.
`CORS_ALLOWED_ORIGINS` has no fallback in code: the gateway refuses to start rather than come
up with CORS silently misconfigured.
